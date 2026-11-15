import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import { as, freshDb, seedProduct, seedStore, uuid, type TestDb } from "./harness.ts";

type Row = Record<string, unknown>;

describe("tenant isolation", () => {
  let pg: TestDb;
  let a: { storeId: string; ownerId: string };
  let b: { storeId: string; ownerId: string };
  let aProduct: string;
  let aDraft: string;
  let bProduct: string;

  before(async () => {
    pg = await freshDb();
    a = await seedStore(pg, "store-a");
    b = await seedStore(pg, "store-b");
    aProduct = (await seedProduct(pg, a.storeId, { slug: "a-tee" })).productId;
    aDraft = (await seedProduct(pg, a.storeId, { slug: "a-draft", status: "draft" })).productId;
    bProduct = (await seedProduct(pg, b.storeId, { slug: "b-tee" })).productId;
  });

  const ids = (rows: Row[]) => rows.map((row) => row.id).sort();

  test("a shopper sees only the current store's published products", async () => {
    const rows = await as(pg, { storeId: a.storeId }, async () => (await pg.query<Row>("select id from products")).rows);
    assert.deepEqual(ids(rows), [aProduct]);
  });

  test("a shopper cannot read another store's catalogue by naming it", async () => {
    const rows = await as(pg, { storeId: a.storeId }, async () =>
      (await pg.query<Row>("select id from products where store_id = $1", [b.storeId])).rows,
    );
    assert.deepEqual(rows, []);
  });

  test("staff see their own store's drafts, but nothing of another store", async () => {
    const rows = await as(pg, { storeId: a.storeId, userId: a.ownerId }, async () =>
      (await pg.query<Row>("select id from products")).rows,
    );
    assert.deepEqual(ids(rows), [aDraft, aProduct].sort());
  });

  test("staff cannot insert into another store", async () => {
    await assert.rejects(
      as(pg, { storeId: a.storeId, userId: a.ownerId }, () =>
        pg.query("insert into products (store_id, slug, title, condition, price) values ($1, 'x', 'x', 'good', 100)", [b.storeId]),
      ),
      /row-level security/,
    );
  });

  test("staff cannot update or delete another store's products", async () => {
    const counts = await as(pg, { storeId: a.storeId, userId: a.ownerId }, async () => {
      const updated = await pg.query("update products set title = 'hacked' where id = $1", [bProduct]);
      const deleted = await pg.query("delete from products where id = $1", [bProduct]);
      return [updated.affectedRows, deleted.affectedRows];
    });
    assert.deepEqual(counts, [0, 0]);
    const { rows } = await pg.query<Row>("select title from products where id = $1", [bProduct]);
    assert.equal(rows[0].title, "b-tee");
  });

  test("staff cannot move a product into another store", async () => {
    await assert.rejects(
      as(pg, { storeId: a.storeId, userId: a.ownerId }, () =>
        pg.query("update products set store_id = $1 where id = $2", [b.storeId, aProduct]),
      ),
      /row-level security/,
    );
  });

  test("a platform admin can see every store's catalogue", async () => {
    const adminId = uuid();
    await pg.query("insert into platform_admins (user_id) values ($1)", [adminId]);
    const rows = await as(pg, { userId: adminId }, async () => (await pg.query<Row>("select id from products")).rows);
    assert.deepEqual(ids(rows), [aDraft, aProduct, bProduct].sort());
  });

  test("a draft store is hidden from shoppers but visible to its staff", async () => {
    const draft = await seedStore(pg, "store-draft", "draft");
    const shopper = await as(pg, {}, async () =>
      (await pg.query<Row>("select id from stores where id = $1", [draft.storeId])).rows,
    );
    const staff = await as(pg, { userId: draft.ownerId }, async () =>
      (await pg.query<Row>("select id from stores where id = $1", [draft.storeId])).rows,
    );
    assert.equal(shopper.length, 0);
    assert.equal(staff.length, 1);
  });

  test("only owners change store settings", async () => {
    const staffId = uuid();
    await pg.query("insert into store_members (store_id, user_id, role) values ($1, $2, 'staff')", [a.storeId, staffId]);
    const byStaff = await as(pg, { storeId: a.storeId, userId: staffId }, async () =>
      (await pg.query("update store_settings set cod_enabled = true where store_id = $1", [a.storeId])).affectedRows,
    );
    const byOwner = await as(pg, { storeId: a.storeId, userId: a.ownerId }, async () =>
      (await pg.query("update store_settings set cod_enabled = true where store_id = $1", [a.storeId])).affectedRows,
    );
    assert.equal(byStaff, 0);
    assert.equal(byOwner, 1);
  });

  test("another store's owner cannot add themselves to this store", async () => {
    await assert.rejects(
      as(pg, { storeId: a.storeId, userId: b.ownerId }, () =>
        pg.query("insert into store_members (store_id, user_id, role) values ($1, $2, 'owner')", [a.storeId, b.ownerId]),
      ),
      /row-level security/,
    );
  });

  describe("private tables", () => {
    for (const table of ["store_payment_configs", "webhook_events", "notification_outbox"]) {
      test(`app_user cannot read ${table}, even as store owner`, async () => {
        await assert.rejects(
          as(pg, { storeId: a.storeId, userId: a.ownerId }, () => pg.query(`select * from ${table}`)),
          /permission denied/,
        );
      });
    }

    test("app_user cannot change stock counts directly", async () => {
      const { variantId } = await seedProduct(pg, a.storeId);
      await assert.rejects(
        as(pg, { storeId: a.storeId, userId: a.ownerId }, () =>
          pg.query("update product_variants set stock_available = 99 where id = $1", [variantId]),
        ),
        /permission denied/,
      );
    });

    test("app_user cannot call the inventory functions", async () => {
      await assert.rejects(
        as(pg, { storeId: a.storeId, userId: a.ownerId }, () => pg.query("select app.release_order($1)", [uuid()])),
        /permission denied/,
      );
    });

    test("app_user cannot create orders or payments directly", async () => {
      await assert.rejects(
        as(pg, { storeId: a.storeId, userId: a.ownerId }, () =>
          pg.query(
            `insert into orders (store_id, number, email, phone, shipping_address, payment_method, subtotal, total)
             values ($1, 1, 'x@y.z', '1', '{}', 'cod', 0, 0)`,
            [a.storeId],
          ),
        ),
        /permission denied/,
      );
    });
  });

  describe("customers", () => {
    let alice: { userId: string; customerId: string; orderId: string };
    let bob: { userId: string; customerId: string; orderId: string };

    const customerWithOrder = async (email: string) => {
      const userId = uuid();
      const customer = await pg.query<{ id: string }>(
        "insert into customers (store_id, user_id, email) values ($1, $2, $3) returning id",
        [a.storeId, userId, email],
      );
      const customerId = customer.rows[0].id;
      const order = await pg.query<{ id: string }>(
        `insert into orders (store_id, number, customer_id, email, phone, shipping_address, payment_method, subtotal, total)
         values ($1, (select coalesce(max(number), 1000) + 1 from orders where store_id = $1), $2, $3, '9999999999', '{}', 'cod', 100, 100)
         returning id`,
        [a.storeId, customerId, email],
      );
      await pg.query(
        `insert into customer_addresses (store_id, customer_id, name, phone, line1, city, state, postal_code)
         values ($1, $2, 'n', '9999999999', 'l', 'c', 's', '400001')`,
        [a.storeId, customerId],
      );
      return { userId, customerId, orderId: order.rows[0].id };
    };

    before(async () => {
      alice = await customerWithOrder("alice@example.com");
      bob = await customerWithOrder("bob@example.com");
    });

    test("a customer sees only their own orders and addresses", async () => {
      const seen = await as(pg, { storeId: a.storeId, userId: alice.userId }, async () => ({
        orders: (await pg.query<Row>("select id from orders")).rows,
        addresses: (await pg.query<Row>("select customer_id from customer_addresses")).rows,
        customers: (await pg.query<Row>("select id from customers")).rows,
      }));
      assert.deepEqual(ids(seen.orders), [alice.orderId]);
      assert.deepEqual(seen.addresses.map((row) => row.customer_id), [alice.customerId]);
      assert.deepEqual(ids(seen.customers), [alice.customerId]);
    });

    test("a customer cannot read another customer's order by id", async () => {
      const rows = await as(pg, { storeId: a.storeId, userId: alice.userId }, async () =>
        (await pg.query<Row>("select id from orders where id = $1", [bob.orderId])).rows,
      );
      assert.deepEqual(rows, []);
    });

    test("a customer's own orders are hidden when browsing a different store", async () => {
      const rows = await as(pg, { storeId: b.storeId, userId: alice.userId }, async () =>
        (await pg.query<Row>("select id from orders")).rows,
      );
      assert.deepEqual(rows, []);
    });

    test("a customer cannot register as someone else", async () => {
      await assert.rejects(
        as(pg, { storeId: a.storeId, userId: alice.userId }, () =>
          pg.query("insert into customers (store_id, user_id, email) values ($1, $2, 'eve@example.com')", [a.storeId, uuid()]),
        ),
        /row-level security/,
      );
    });

    test("a customer cannot add an address to another customer", async () => {
      await assert.rejects(
        as(pg, { storeId: a.storeId, userId: alice.userId }, () =>
          pg.query(
            `insert into customer_addresses (store_id, customer_id, name, phone, line1, city, state, postal_code)
             values ($1, $2, 'n', '1', 'l', 'c', 's', '400001')`,
            [a.storeId, bob.customerId],
          ),
        ),
        /row-level security/,
      );
    });

    test("store staff see all of their store's customers and orders", async () => {
      const seen = await as(pg, { storeId: a.storeId, userId: a.ownerId }, async () => ({
        orders: (await pg.query<Row>("select id from orders")).rows,
        customers: (await pg.query<Row>("select id from customers")).rows,
      }));
      assert.deepEqual(ids(seen.orders), [alice.orderId, bob.orderId].sort());
      assert.deepEqual(ids(seen.customers), [alice.customerId, bob.customerId].sort());
    });

    test("another store's owner sees none of them", async () => {
      const seen = await as(pg, { storeId: a.storeId, userId: b.ownerId }, async () => ({
        orders: (await pg.query<Row>("select id from orders")).rows,
        customers: (await pg.query<Row>("select id from customers")).rows,
      }));
      assert.deepEqual(seen, { orders: [], customers: [] });
    });
  });
});
