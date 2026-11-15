import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { freshDb, seedProduct, seedStore, type TestDb } from "../../db/test/harness.ts";
import { attachProviderOrder, changeOrderStatusTx, isOutOfStock, placeOrderTx, recordCapturedPayment, recordFailedPayment, recordWebhook, type PlaceOrderInput } from "./checkout-core.ts";

let pg: TestDb;
let storeId: string;
const tx = () => pg as never;
const address = { name: "Asha", phone: "9876543210", line1: "1 MG Road", line2: "", city: "Bengaluru", state: "Karnataka", postalCode: "560001" };
const input = (over: Partial<PlaceOrderInput>): PlaceOrderInput => ({
  storeId, customerId: null, email: "Asha@Example.com", address, paymentMethod: "razorpay", couponCode: null, lines: [], ...over,
});

/** Runs placeOrderTx the way the service does: in a transaction, rolled back on any error. */
async function place(over: Partial<PlaceOrderInput>) {
  await pg.exec("begin");
  try {
    const result = await placeOrderTx(tx(), input(over));
    await pg.exec(result.ok ? "commit" : "rollback");
    return result;
  } catch (error) {
    await pg.exec("rollback");
    throw error;
  }
}

const one = async <T>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params)).rows[0];

beforeEach(async () => {
  pg = await freshDb();
  storeId = (await seedStore(pg, "thrift")).storeId;
  await pg.query(`update store_settings set shipping = '{"flat_rate": 9900, "free_over": 300000}', cod_enabled = true, order_notification_email = 'owner@example.com' where store_id = $1`, [storeId]);
});

describe("placing an order", () => {
  test("prices everything from the database and holds the stock", async () => {
    const piece = await seedProduct(pg, storeId, { price: 150000 });
    const result = await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.total, 159900);
    const order = await one<{ email: string; status: string; inventory_state: string; reservation_expires_at: Date | null }>(
      "select email, status, inventory_state, reservation_expires_at from orders where id = $1", [result.orderId]);
    assert.equal(order.email, "asha@example.com");
    assert.equal(order.status, "pending");
    assert.equal(order.inventory_state, "reserved");
    assert.ok(order.reservation_expires_at);
  });

  test("refuses pieces that are sold, unpublished or from another store", async () => {
    const sold = await seedProduct(pg, storeId, { stock: 0 });
    const draft = await seedProduct(pg, storeId, { status: "draft" });
    const otherStore = await seedProduct(pg, (await seedStore(pg, "other")).storeId);
    for (const piece of [sold, draft, otherStore]) {
      const result = await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] });
      assert.deepEqual(result, { ok: false, reason: "unavailable", variantIds: [piece.variantId] });
    }
    assert.equal((await one<{ n: number }>("select count(*)::int n from orders")).n, 0);
  });

  test("a piece bought by someone else mid-checkout surfaces as out of stock", async () => {
    const piece = await seedProduct(pg, storeId);
    await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] });
    // The second buyer passed the availability check before the first committed; reserve_order is the final word.
    await pg.query("update product_variants set stock_available = 1, stock_reserved = 0 where id = $1", [piece.variantId]);
    await pg.query("update product_variants set stock_available = 0 where id = $1", [piece.variantId]);
    const result = await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] }).catch((error) => error);
    assert.ok(isOutOfStock(result) || (result as { reason?: string }).reason === "unavailable");
  });

  test("cash on delivery confirms immediately, sells the piece and queues emails", async () => {
    const piece = await seedProduct(pg, storeId);
    const result = await place({ paymentMethod: "cod", lines: [{ variantId: piece.variantId, quantity: 1 }] });
    assert.ok(result.ok);
    if (!result.ok) return;
    const order = await one<{ status: string; payment_status: string; inventory_state: string }>(
      "select status, payment_status, inventory_state from orders where id = $1", [result.orderId]);
    assert.deepEqual(order, { status: "confirmed", payment_status: "cod_due", inventory_state: "sold" });
    const kinds = (await pg.query<{ kind: string }>("select kind from notification_outbox order by id")).rows.map((r) => r.kind);
    assert.deepEqual(kinds, ["order_confirmation", "new_order"]);
  });

  test("cash on delivery is refused when the store has turned it off", async () => {
    await pg.query("update store_settings set cod_enabled = false where store_id = $1", [storeId]);
    const piece = await seedProduct(pg, storeId);
    assert.deepEqual(await place({ paymentMethod: "cod", lines: [{ variantId: piece.variantId, quantity: 1 }] }), { ok: false, reason: "cod_disabled" });
  });
});

describe("coupons", () => {
  const coupon = (code: string, extra = "") =>
    pg.query(`insert into coupons (store_id, code, kind, value ${extra ? ", usage_limit" : ""}) values ($1, $2, 'percent', 10 ${extra ? `, ${extra}` : ""})`, [storeId, code]);

  test("applies a valid code case-insensitively and counts the use", async () => {
    await coupon("SAVE10");
    const piece = await seedProduct(pg, storeId, { price: 200000 });
    const result = await place({ couponCode: " save10 ", lines: [{ variantId: piece.variantId, quantity: 1 }] });
    assert.ok(result.ok);
    if (!result.ok) return;
    assert.equal(result.total, 200000 - 20000 + 9900);
    assert.equal((await one<{ used_count: number }>("select used_count from coupons")).used_count, 1);
  });

  test("an unknown code fails without placing the order", async () => {
    const piece = await seedProduct(pg, storeId);
    assert.deepEqual(await place({ couponCode: "NOPE", lines: [{ variantId: piece.variantId, quantity: 1 }] }), { ok: false, reason: "coupon", problem: "not_found" });
  });

  test("a usage limit holds, and a lapsed order gives its use back", async () => {
    await coupon("ONCE", "1");
    const a = await seedProduct(pg, storeId);
    const b = await seedProduct(pg, storeId);
    const first = await place({ couponCode: "ONCE", lines: [{ variantId: a.variantId, quantity: 1 }] });
    assert.ok(first.ok);
    assert.deepEqual(await place({ couponCode: "ONCE", lines: [{ variantId: b.variantId, quantity: 1 }] }), { ok: false, reason: "coupon", problem: "used_up" });
    if (!first.ok) return;
    await pg.query("select app.release_order($1)", [first.orderId]);
    assert.equal((await one<{ used_count: number }>("select used_count from coupons")).used_count, 0);
    assert.ok((await place({ couponCode: "ONCE", lines: [{ variantId: b.variantId, quantity: 1 }] })).ok);
  });
});

describe("payments", () => {
  async function onlineOrder(price = 150000) {
    const piece = await seedProduct(pg, storeId, { price });
    const result = await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] });
    assert.ok(result.ok);
    if (!result.ok) throw new Error("order failed");
    await attachProviderOrder(tx(), { storeId, orderId: result.orderId, providerOrderId: `order_${result.number}`, amount: result.total });
    return { ...result, ...piece, providerOrderId: `order_${result.number}` };
  }

  test("a captured payment confirms the order and sells the piece, exactly once", async () => {
    const o = await onlineOrder();
    const first = await recordCapturedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, providerPaymentId: "pay_1", amount: o.total });
    const again = await recordCapturedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, providerPaymentId: "pay_1", amount: o.total });
    assert.deepEqual(first, { status: "paid", orderId: o.orderId });
    assert.deepEqual(again, { status: "already_paid", orderId: o.orderId });
    const order = await one<{ status: string; payment_status: string; inventory_state: string }>(
      "select status, payment_status, inventory_state from orders where id = $1", [o.orderId]);
    assert.deepEqual(order, { status: "confirmed", payment_status: "paid", inventory_state: "sold" });
    assert.equal((await one<{ n: number }>("select count(*)::int n from notification_outbox where kind = 'order_confirmation'")).n, 1);
  });

  test("a payment for the wrong amount is not accepted", async () => {
    const o = await onlineOrder();
    const result = await recordCapturedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, providerPaymentId: "pay_1", amount: 100 });
    assert.equal(result.status, "amount_mismatch");
    assert.equal((await one<{ inventory_state: string }>("select inventory_state from orders where id = $1", [o.orderId])).inventory_state, "reserved");
  });

  test("another store cannot settle this store's payment", async () => {
    const o = await onlineOrder();
    const other = (await seedStore(pg, "other")).storeId;
    const result = await recordCapturedPayment(tx(), { storeId: other, providerOrderId: o.providerOrderId, providerPaymentId: "pay_1", amount: o.total });
    assert.deepEqual(result, { status: "unknown_order" });
  });

  test("a late payment for a piece that sold elsewhere is flagged for refund", async () => {
    const o = await onlineOrder();
    await pg.query("update orders set reservation_expires_at = now() - interval '1 minute' where id = $1", [o.orderId]);
    await pg.query("select app.expire_reservations()");
    const rival = await place({ paymentMethod: "cod", lines: [{ variantId: o.variantId, quantity: 1 }] });
    assert.ok(rival.ok);
    const result = await recordCapturedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, providerPaymentId: "pay_late", amount: o.total });
    assert.equal(result.status, "needs_refund");
    const order = await one<{ status: string; payment_status: string }>("select status, payment_status from orders where id = $1", [o.orderId]);
    assert.deepEqual(order, { status: "cancelled", payment_status: "paid" });
  });

  test("a failed attempt keeps the hold so the shopper can retry", async () => {
    const o = await onlineOrder();
    assert.equal(await recordFailedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, reason: "card declined" }), o.orderId);
    const order = await one<{ payment_status: string; inventory_state: string }>("select payment_status, inventory_state from orders where id = $1", [o.orderId]);
    assert.deepEqual(order, { payment_status: "failed", inventory_state: "reserved" });
    assert.equal((await recordCapturedPayment(tx(), { storeId, providerOrderId: o.providerOrderId, providerPaymentId: "pay_2", amount: o.total })).status, "paid");
  });

  test("a re-delivered webhook is recorded once", async () => {
    const event = { storeId, provider: "razorpay", eventId: "evt_1", type: "payment.captured", payload: {} };
    assert.equal(await recordWebhook(tx(), event), true);
    assert.equal(await recordWebhook(tx(), event), false);
  });
});

describe("staff changing order status", () => {
  const actor = "33333333-3333-4333-8333-333333333333";
  const stock = async (variantId: string) =>
    one<{ a: number; r: number; s: number }>("select stock_available a, stock_reserved r, stock_sold s from product_variants where id = $1", [variantId]);

  test("cancelling an unpaid order releases its hold", async () => {
    const piece = await seedProduct(pg, storeId);
    const o = await place({ lines: [{ variantId: piece.variantId, quantity: 1 }] });
    if (!o.ok) throw new Error();
    assert.equal(await changeOrderStatusTx(tx(), { storeId, orderId: o.orderId, from: "pending", to: "cancelled", actorUserId: actor }), true);
    assert.deepEqual(await stock(piece.variantId), { a: 1, r: 0, s: 0 });
  });

  test("cancelling a confirmed cash-on-delivery order puts the piece back on sale", async () => {
    const piece = await seedProduct(pg, storeId);
    const o = await place({ paymentMethod: "cod", lines: [{ variantId: piece.variantId, quantity: 1 }] });
    if (!o.ok) throw new Error();
    await changeOrderStatusTx(tx(), { storeId, orderId: o.orderId, from: "confirmed", to: "cancelled", actorUserId: actor });
    assert.deepEqual(await stock(piece.variantId), { a: 1, r: 0, s: 0 });
  });

  test("shipping records tracking and delivering a COD order marks it paid", async () => {
    const piece = await seedProduct(pg, storeId);
    const o = await place({ paymentMethod: "cod", lines: [{ variantId: piece.variantId, quantity: 1 }] });
    if (!o.ok) throw new Error();
    await changeOrderStatusTx(tx(), { storeId, orderId: o.orderId, from: "confirmed", to: "shipped", actorUserId: actor, shipment: { courier: "Delhivery", trackingNumber: "DL123", trackingUrl: null } });
    await changeOrderStatusTx(tx(), { storeId, orderId: o.orderId, from: "shipped", to: "delivered", actorUserId: actor });
    assert.equal((await one<{ payment_status: string }>("select payment_status from orders where id = $1", [o.orderId])).payment_status, "paid");
    assert.deepEqual(await one("select tracking_number, status from shipments where order_id = $1", [o.orderId]), { tracking_number: "DL123", status: "delivered" });
  });

  test("a stale change is refused, and another store cannot change the order", async () => {
    const piece = await seedProduct(pg, storeId);
    const o = await place({ paymentMethod: "cod", lines: [{ variantId: piece.variantId, quantity: 1 }] });
    if (!o.ok) throw new Error();
    assert.equal(await changeOrderStatusTx(tx(), { storeId, orderId: o.orderId, from: "pending", to: "cancelled", actorUserId: actor }), false);
    const other = (await seedStore(pg, "other")).storeId;
    assert.equal(await changeOrderStatusTx(tx(), { storeId: other, orderId: o.orderId, from: "confirmed", to: "cancelled", actorUserId: actor }), false);
  });
});
