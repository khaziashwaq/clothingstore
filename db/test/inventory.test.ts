import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { freshDb, seedProduct, seedStore, type TestDb } from "./harness.ts";

type Line = { productId: string; variantId: string; quantity?: number };

let pg: TestDb;
let storeId: string;

/** Creates an online-payment order with items, as checkout does (owner role). */
async function createOrder(lines: Line[], { expiresAt = "2099-01-01", method = "razorpay" } = {}) {
  const { rows } = await pg.query<{ id: string }>(
    `insert into orders (store_id, number, email, phone, shipping_address, payment_method,
                         subtotal, total, reservation_expires_at)
     values ($1, (select coalesce(max(number), 1000) + 1 from orders where store_id = $1),
             'buyer@example.com', '9999999999', '{}', $2, 100, 100, $3)
     returning id`,
    [storeId, method, expiresAt],
  );
  const orderId = rows[0].id;
  for (const line of lines) {
    await pg.query(
      `insert into order_items (store_id, order_id, product_id, variant_id, title, size, unit_price, quantity)
       values ($1, $2, $3, $4, 'item', 'One size', 100, $5)`,
      [storeId, orderId, line.productId, line.variantId, line.quantity ?? 1],
    );
  }
  return orderId;
}

/** Places an order the way checkout must: create and reserve in one transaction. */
async function checkout(lines: Line[], options?: { expiresAt?: string }) {
  await pg.exec("begin");
  try {
    const orderId = await createOrder(lines, options);
    await pg.query("select app.reserve_order($1)", [orderId]);
    await pg.exec("commit");
    return orderId;
  } catch (error) {
    await pg.exec("rollback");
    throw error;
  }
}

const stock = async (variantId: string) =>
  (
    await pg.query<{ available: number; reserved: number; sold: number }>(
      "select stock_available available, stock_reserved reserved, stock_sold sold from product_variants where id = $1",
      [variantId],
    )
  ).rows[0];

const movements = async (variantId: string) =>
  (await pg.query<{ kind: string; quantity: number }>(
    "select kind, quantity from inventory_movements where variant_id = $1 order by id",
    [variantId],
  )).rows.map((row) => `${row.kind}:${row.quantity}`);

const scalar = async <T>(sql: string, params: unknown[]) =>
  Object.values((await pg.query<Record<string, T>>(sql, params)).rows[0])[0];

beforeEach(async () => {
  pg = await freshDb();
  storeId = (await seedStore(pg, "thrift")).storeId;
});

describe("one-of-one pieces", () => {
  test("the first checkout holds the piece; a second checkout for it fails cleanly", async () => {
    const piece = await seedProduct(pg, storeId, { stock: 1 });
    await checkout([piece]);
    await assert.rejects(checkout([piece]), /out_of_stock/);
    assert.deepEqual(await stock(piece.variantId), { available: 0, reserved: 1, sold: 0 });
    // The failed checkout left no order behind.
    assert.equal(await scalar("select count(*)::int from orders where store_id = $1", [storeId]), 1);
  });

  test("an order with one unavailable item reserves nothing at all", async () => {
    const free = await seedProduct(pg, storeId, { stock: 1 });
    const taken = await seedProduct(pg, storeId, { stock: 1 });
    await checkout([taken]);
    await assert.rejects(checkout([free, taken]), /out_of_stock/);
    assert.deepEqual(await stock(free.variantId), { available: 1, reserved: 0, sold: 0 });
  });
});

describe("multi-unit variants", () => {
  test("never sells more units than exist", async () => {
    const tee = await seedProduct(pg, storeId, { stock: 3 });
    await checkout([{ ...tee, quantity: 2 }]);
    await assert.rejects(checkout([{ ...tee, quantity: 2 }]), /out_of_stock/);
    await checkout([{ ...tee, quantity: 1 }]);
    assert.deepEqual(await stock(tee.variantId), { available: 0, reserved: 3, sold: 0 });
  });
});

describe("settling a paid order", () => {
  test("moves held stock to sold, once", async () => {
    const piece = await seedProduct(pg, storeId);
    const orderId = await checkout([piece]);
    assert.equal(await scalar("select app.settle_order_sale($1)", [orderId]), "sold");
    assert.equal(await scalar("select app.settle_order_sale($1)", [orderId]), "already_sold");
    assert.deepEqual(await stock(piece.variantId), { available: 0, reserved: 0, sold: 1 });
    assert.deepEqual(await movements(piece.variantId), ["reserve:1", "sale:1"]);
  });

  test("a payment that arrives after the hold lapsed still sells, if the piece is still there", async () => {
    const piece = await seedProduct(pg, storeId);
    const orderId = await checkout([piece]);
    await pg.query("select app.release_order($1)", [orderId]);
    assert.equal(await scalar("select app.settle_order_sale($1)", [orderId]), "sold");
    assert.deepEqual(await stock(piece.variantId), { available: 0, reserved: 0, sold: 1 });
  });

  test("a late payment for a piece someone else has bought is reported, and changes nothing", async () => {
    const piece = await seedProduct(pg, storeId);
    const late = await checkout([piece]);
    await pg.query("select app.release_order($1)", [late]);
    const other = await checkout([piece]);
    await pg.query("select app.settle_order_sale($1)", [other]);

    assert.equal(await scalar("select app.settle_order_sale($1)", [late]), "unavailable");
    assert.deepEqual(await stock(piece.variantId), { available: 0, reserved: 0, sold: 1 });
    assert.equal(await scalar("select inventory_state from orders where id = $1", [late]), "released");
  });
});

describe("releasing and restocking", () => {
  test("releasing a hold puts the piece back on sale, once", async () => {
    const piece = await seedProduct(pg, storeId);
    const orderId = await checkout([piece]);
    assert.equal(await scalar("select app.release_order($1)", [orderId]), true);
    assert.equal(await scalar("select app.release_order($1)", [orderId]), false);
    assert.deepEqual(await stock(piece.variantId), { available: 1, reserved: 0, sold: 0 });
  });

  test("a sold order can be restocked after a cancellation or return, once", async () => {
    const piece = await seedProduct(pg, storeId);
    const orderId = await checkout([piece]);
    await pg.query("select app.settle_order_sale($1)", [orderId]);
    assert.equal(await scalar("select app.restock_order($1)", [orderId]), true);
    assert.equal(await scalar("select app.restock_order($1)", [orderId]), false);
    assert.deepEqual(await stock(piece.variantId), { available: 1, reserved: 0, sold: 0 });
    assert.deepEqual(await movements(piece.variantId), ["reserve:1", "sale:1", "return:1"]);
  });

  test("a held order cannot be restocked, and a sold one cannot be released", async () => {
    const piece = await seedProduct(pg, storeId);
    const orderId = await checkout([piece]);
    assert.equal(await scalar("select app.restock_order($1)", [orderId]), false);
    await pg.query("select app.settle_order_sale($1)", [orderId]);
    assert.equal(await scalar("select app.release_order($1)", [orderId]), false);
    assert.deepEqual(await stock(piece.variantId), { available: 0, reserved: 0, sold: 1 });
  });
});

describe("expiring checkouts", () => {
  test("releases only lapsed, unpaid online orders and cancels them", async () => {
    const lapsed = await seedProduct(pg, storeId);
    const live = await seedProduct(pg, storeId);
    const paid = await seedProduct(pg, storeId);
    const lapsedOrder = await checkout([lapsed], { expiresAt: "2000-01-01" });
    await checkout([live], { expiresAt: "2099-01-01" });
    const paidOrder = await checkout([paid], { expiresAt: "2000-01-01" });
    await pg.query("update orders set payment_status = 'paid' where id = $1", [paidOrder]);

    assert.equal(await scalar("select app.expire_reservations()", []), 1);
    assert.equal(await scalar("select app.expire_reservations()", []), 0);

    assert.deepEqual(await stock(lapsed.variantId), { available: 1, reserved: 0, sold: 0 });
    assert.deepEqual(await stock(live.variantId), { available: 0, reserved: 1, sold: 0 });
    assert.deepEqual(await stock(paid.variantId), { available: 0, reserved: 1, sold: 0 });
    assert.equal(await scalar("select status from orders where id = $1", [lapsedOrder]), "cancelled");
    assert.equal(
      await scalar("select kind from order_events where order_id = $1", [lapsedOrder]),
      "reservation_expired",
    );
  });
});

describe("manual stock changes", () => {
  test("restocks and corrections are logged, and stock can never go negative", async () => {
    const { variantId } = await seedProduct(pg, storeId, { stock: 1 });
    assert.equal(await scalar("select app.adjust_stock($1, $2, 2, null, 'found two more')", [storeId, variantId]), 3);
    await assert.rejects(pg.query("select app.adjust_stock($1, $2, -4, null, '')", [storeId, variantId]), /invalid_adjustment/);
    assert.deepEqual(await movements(variantId), ["restock:2"]);
  });

  test("cannot adjust another store's stock", async () => {
    const other = (await seedStore(pg, "other")).storeId;
    const { variantId } = await seedProduct(pg, other, { stock: 1 });
    await assert.rejects(pg.query("select app.adjust_stock($1, $2, 5, null, '')", [storeId, variantId]), /invalid_adjustment/);
  });
});
