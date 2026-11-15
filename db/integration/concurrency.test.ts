/**
 * Real concurrency against Postgres on a Neon branch: many buyers at once, each on
 * its own connection. PGlite cannot do this (one connection), so this suite runs
 * only with `npm run test:integration`, against DATABASE_URL_UNPOOLED (the dev branch).
 * It creates its own store and deletes it afterwards.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED;
const pool = new pg.Pool({ connectionString: url, max: 25 });
let storeId: string;

before(async () => {
  assert.ok(url, "DATABASE_URL_UNPOOLED must be set");
  const { rows } = await pool.query<{ id: string }>(
    "insert into stores (slug, name, status) values ($1, 'Concurrency test', 'active') returning id",
    [`race-${Date.now().toString(36)}`],
  );
  storeId = rows[0].id;
});

after(async () => {
  if (storeId) await pool.query("delete from stores where id = $1", [storeId]);
  await pool.end();
});

async function product(stock: number) {
  const { rows } = await pool.query<{ product_id: string; variant_id: string }>(
    `with p as (
       insert into products (store_id, slug, title, condition, price, status)
       values ($1, $2, 'piece', 'good', 100000, 'published') returning id
     )
     insert into product_variants (store_id, product_id, stock_available)
     select $1, p.id, $3 from p returning product_id, id as variant_id`,
    [storeId, `piece-${crypto.randomUUID().slice(0, 8)}`, stock],
  );
  return rows[0];
}

/** One buyer's checkout: its own connection and transaction, as in production. */
async function checkout(productId: string, variantId: string): Promise<"won" | "out_of_stock"> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const order = await client.query<{ id: string }>(
      `update stores set next_order_number = next_order_number + 1 where id = $1
       returning next_order_number - 1 as number`,
      [storeId],
    );
    const { rows } = await client.query<{ id: string }>(
      `insert into orders (store_id, number, email, phone, shipping_address, payment_method, subtotal, total,
                           reservation_expires_at)
       values ($1, $2, 'b@example.com', '9999999999', '{}', 'razorpay', 100000, 100000, now() + interval '15 minutes')
       returning id`,
      [storeId, Object.values(order.rows[0])[0]],
    );
    await client.query(
      `insert into order_items (store_id, order_id, product_id, variant_id, title, size, unit_price, quantity)
       values ($1, $2, $3, $4, 'piece', 'One size', 100000, 1)`,
      [storeId, rows[0].id, productId, variantId],
    );
    await client.query("select app.reserve_order($1)", [rows[0].id]);
    await client.query("commit");
    return "won";
  } catch (error) {
    await client.query("rollback");
    if ((error as Error).message === "out_of_stock") return "out_of_stock";
    throw error;
  } finally {
    client.release();
  }
}

const stock = async (variantId: string) =>
  (await pool.query("select stock_available a, stock_reserved r, stock_sold s from product_variants where id = $1", [variantId]))
    .rows[0];

test("20 buyers race for a one-of-one piece: exactly one wins", async () => {
  const { product_id, variant_id } = await product(1);
  const results = await Promise.all(Array.from({ length: 20 }, () => checkout(product_id, variant_id)));
  assert.equal(results.filter((r) => r === "won").length, 1);
  assert.deepEqual(await stock(variant_id), { a: 0, r: 1, s: 0 });
});

test("25 buyers race for 5 units: exactly 5 win", async () => {
  const { product_id, variant_id } = await product(5);
  const results = await Promise.all(Array.from({ length: 25 }, () => checkout(product_id, variant_id)));
  assert.equal(results.filter((r) => r === "won").length, 5);
  assert.deepEqual(await stock(variant_id), { a: 0, r: 5, s: 0 });
});

test("10 simultaneous payment confirmations for one order settle it exactly once", async () => {
  const { product_id, variant_id } = await product(1);
  assert.equal(await checkout(product_id, variant_id), "won");
  const { rows } = await pool.query<{ order_id: string }>(
    "select order_id from order_items where variant_id = $1", [variant_id],
  );
  const outcomes = await Promise.all(
    Array.from({ length: 10 }, async () =>
      (await pool.query<{ r: string }>("select app.settle_order_sale($1) r", [rows[0].order_id])).rows[0].r,
    ),
  );
  assert.equal(outcomes.filter((o) => o === "sold").length, 1);
  assert.equal(outcomes.filter((o) => o === "already_sold").length, 9);
  assert.deepEqual(await stock(variant_id), { a: 0, r: 0, s: 1 });
  const sales = await pool.query("select count(*)::int n from inventory_movements where variant_id = $1 and kind = 'sale'", [variant_id]);
  assert.equal(sales.rows[0].n, 1);
});
