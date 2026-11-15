/**
 * Checkout and payment state changes. Every function runs inside a transaction
 * the caller opens on the owner role, and filters by store_id itself. The client
 * supplies only what it is buying and where to send it: prices, availability,
 * discounts and totals are all worked out here from the database.
 *
 * Pure of framework imports, so it runs against PGlite in tests.
 */
import { computeTotals, couponProblem, type Coupon, type CouponProblem, type PricedLine } from "./pricing.ts";

export type Tx = { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }> };

export type Address = {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
};

export type PlaceOrderInput = {
  storeId: string;
  customerId: string | null;
  email: string;
  address: Address;
  paymentMethod: "razorpay" | "cod";
  couponCode: string | null;
  lines: { variantId: string; quantity: number }[];
  /** How long an unpaid online order holds its stock. */
  holdMinutes?: number;
  now?: Date;
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; number: number; total: number; paymentMethod: "razorpay" | "cod" }
  | { ok: false; reason: "empty" | "cod_disabled" }
  | { ok: false; reason: "unavailable"; variantIds: string[] }
  | { ok: false; reason: "coupon"; problem: CouponProblem | "not_found" };

type LineRow = { variant_id: string; product_id: string; title: string; size: string; image: string | null; price: number; available: number };

/** Prices and availability for the requested variants, from published products in this store only. */
export async function priceLines(tx: Tx, storeId: string, lines: { variantId: string; quantity: number }[]) {
  const ids = [...new Set(lines.map((l) => l.variantId))];
  const { rows } = await tx.query<LineRow>(
    `select v.id as variant_id, p.id as product_id, p.title, v.size,
            (select i.path from public.product_images i where i.product_id = p.id order by i.position limit 1) as image,
            coalesce(v.price_override, p.price)::int as price, v.stock_available as available
     from public.product_variants v join public.products p on p.id = v.product_id
     where v.store_id = $1 and v.id = any($2::uuid[]) and p.status = 'published'`,
    [storeId, ids],
  );
  const byId = new Map(rows.map((row) => [row.variant_id, row]));
  const priced = lines.flatMap((line) => {
    const row = byId.get(line.variantId);
    return row ? [{ ...row, quantity: line.quantity }] : [];
  });
  const unavailable = lines
    .filter((line) => {
      const row = byId.get(line.variantId);
      return !row || row.available < line.quantity;
    })
    .map((line) => line.variantId);
  return { priced, unavailable };
}

export async function loadCoupon(tx: Tx, storeId: string, code: string): Promise<(Coupon & { id: string }) | null> {
  const { rows } = await tx.query<{
    id: string; kind: "percent" | "fixed"; value: string; min_order: string; starts_at: Date | null;
    expires_at: Date | null; active: boolean; usage_limit: number | null; used_count: number; product_ids: string[] | null;
  }>(
    `select c.id, c.kind, c.value, c.min_order, c.starts_at, c.expires_at, c.active, c.usage_limit, c.used_count,
            (select array_agg(cp.product_id) from public.coupon_products cp where cp.coupon_id = c.id) as product_ids
     from public.coupons c where c.store_id = $1 and c.code = $2`,
    [storeId, code.trim().toUpperCase()],
  );
  const c = rows[0];
  if (!c) return null;
  return {
    id: c.id,
    kind: c.kind,
    value: Number(c.value),
    minOrder: Number(c.min_order),
    productIds: c.product_ids,
    startsAt: c.starts_at,
    expiresAt: c.expires_at,
    active: c.active,
    remainingUses: c.usage_limit === null ? null : c.usage_limit - c.used_count,
  };
}

const event = (tx: Tx, storeId: string, orderId: string, kind: string, toStatus: string | null, message: string, fromStatus: string | null = null) =>
  tx.query(
    `insert into public.order_events (store_id, order_id, kind, from_status, to_status, message)
     values ($1, $2, $3, $4, $5, $6)`,
    [storeId, orderId, kind, fromStatus, toStatus, message],
  );

const notify = (tx: Tx, storeId: string, kind: string, recipient: string, payload: Record<string, unknown>) =>
  tx.query(
    "insert into public.notification_outbox (store_id, kind, recipient, payload) values ($1, $2, $3, $4)",
    [storeId, kind, recipient, payload],
  );

/**
 * Creates an order and reserves its stock. If any item is short, reserve_order
 * raises 'out_of_stock' and the caller's transaction must roll back; use
 * isOutOfStock() to turn that into a message for the shopper.
 */
export async function placeOrderTx(tx: Tx, input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const now = input.now ?? new Date();
  const lines = input.lines.filter((l) => l.quantity > 0);
  if (!lines.length) return { ok: false, reason: "empty" };

  const settings = (
    await tx.query<{ shipping: { flat_rate?: number; free_over?: number | null }; cod_enabled: boolean; owner_email: string | null }>(
      `select s.shipping, s.cod_enabled, s.order_notification_email as owner_email
       from public.store_settings s join public.stores st on st.id = s.store_id
       where s.store_id = $1 and st.status = 'active'`,
      [input.storeId],
    )
  ).rows[0];
  if (!settings) throw new Error("Store is not open for orders");
  if (input.paymentMethod === "cod" && !settings.cod_enabled) return { ok: false, reason: "cod_disabled" };

  const { priced, unavailable } = await priceLines(tx, input.storeId, lines);
  if (unavailable.length) return { ok: false, reason: "unavailable", variantIds: unavailable };

  const pricedLines: PricedLine[] = priced.map((l) => ({ productId: l.product_id, unitPrice: l.price, quantity: l.quantity }));
  let coupon: (Coupon & { id: string }) | null = null;
  if (input.couponCode) {
    coupon = await loadCoupon(tx, input.storeId, input.couponCode);
    if (!coupon) return { ok: false, reason: "coupon", problem: "not_found" };
    const problem = couponProblem(coupon, pricedLines, now);
    if (problem) return { ok: false, reason: "coupon", problem };
    const claimed = await tx.query<{ ok: boolean }>("select app.claim_coupon($1) as ok", [coupon.id]);
    if (!claimed.rows[0].ok) return { ok: false, reason: "coupon", problem: "used_up" };
  }

  const shipping = { flat_rate: settings.shipping.flat_rate ?? 0, free_over: settings.shipping.free_over ?? null };
  const totals = computeTotals(pricedLines, shipping, coupon, now);

  const number = (
    await tx.query<{ number: number }>(
      "update public.stores set next_order_number = next_order_number + 1 where id = $1 returning next_order_number - 1 as number",
      [input.storeId],
    )
  ).rows[0].number;

  const holdUntil = input.paymentMethod === "razorpay" ? new Date(now.getTime() + (input.holdMinutes ?? 15) * 60_000) : null;
  const order = (
    await tx.query<{ id: string }>(
      `insert into public.orders (store_id, number, customer_id, email, phone, shipping_address, payment_method,
                                  payment_status, subtotal, discount, shipping, total, coupon_id, coupon_code,
                                  reservation_expires_at)
       values ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, $9, $10, $11, $12, $13, $14)
       returning id`,
      [input.storeId, number, input.customerId, input.email.toLowerCase(), input.address.phone, input.address,
       input.paymentMethod, totals.subtotal, totals.discount, totals.shipping, totals.total,
       coupon?.id ?? null, coupon ? input.couponCode!.trim().toUpperCase() : null, holdUntil],
    )
  ).rows[0];

  for (const line of priced) {
    await tx.query(
      `insert into public.order_items (store_id, order_id, product_id, variant_id, title, size, image_path, unit_price, quantity)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [input.storeId, order.id, line.product_id, line.variant_id, line.title, line.size, line.image, line.price, line.quantity],
    );
  }

  await tx.query("select app.reserve_order($1)", [order.id]);
  await event(tx, input.storeId, order.id, "placed", "pending", `Order placed, paying by ${input.paymentMethod === "cod" ? "cash on delivery" : "online payment"}.`);

  if (input.paymentMethod === "cod") {
    // Cash on delivery: the order is confirmed and the pieces are taken off sale now.
    await tx.query("select app.settle_order_sale($1)", [order.id]);
    await tx.query("update public.orders set status = 'confirmed', payment_status = 'cod_due', updated_at = now() where id = $1", [order.id]);
    await tx.query(
      "insert into public.payments (store_id, order_id, provider, amount, status) values ($1, $2, 'cod', $3, 'created')",
      [input.storeId, order.id, totals.total],
    );
    await event(tx, input.storeId, order.id, "confirmed", "confirmed", "Confirmed for cash on delivery.", "pending");
    await notify(tx, input.storeId, "order_confirmation", input.email, { orderId: order.id });
    if (settings.owner_email) await notify(tx, input.storeId, "new_order", settings.owner_email, { orderId: order.id });
  }

  return { ok: true, orderId: order.id, number, total: totals.total, paymentMethod: input.paymentMethod };
}

/** True for the error reserve_order raises when an item sold out mid-checkout. */
export const isOutOfStock = (error: unknown): error is Error & { detail?: string } =>
  error instanceof Error && error.message === "out_of_stock";

export type PaymentOutcome =
  | { status: "paid"; orderId: string }
  | { status: "already_paid"; orderId: string }
  | { status: "needs_refund"; orderId: string; providerPaymentId: string; amount: number }
  | { status: "amount_mismatch"; orderId: string }
  | { status: "unknown_order" };

/**
 * Records a verified, captured payment and settles the order's stock. Safe to
 * call any number of times for the same payment (checkout callback and webhook
 * both call it): only the first call changes anything.
 */
export async function recordCapturedPayment(
  tx: Tx,
  input: { storeId: string; providerOrderId: string; providerPaymentId: string; amount: number; method?: string | null },
): Promise<PaymentOutcome> {
  const payment = (
    await tx.query<{ id: string; order_id: string; status: string; amount: string; email: string; order_status: string }>(
      `select p.id, p.order_id, p.status, p.amount, o.email, o.status as order_status
       from public.payments p join public.orders o on o.id = p.order_id
       where p.store_id = $1 and p.provider = 'razorpay' and p.provider_order_id = $2
       for update of p`,
      [input.storeId, input.providerOrderId],
    )
  ).rows[0];
  if (!payment) return { status: "unknown_order" };
  if (payment.status === "captured") return { status: "already_paid", orderId: payment.order_id };
  if (Number(payment.amount) !== input.amount) {
    await event(tx, input.storeId, payment.order_id, "payment_amount_mismatch", null,
      `Payment ${input.providerPaymentId} was for ${input.amount} paise, but the order total is ${payment.amount}.`);
    return { status: "amount_mismatch", orderId: payment.order_id };
  }

  await tx.query(
    `update public.payments set status = 'captured', provider_payment_id = $2, method = $3, updated_at = now() where id = $1`,
    [payment.id, input.providerPaymentId, input.method ?? null],
  );
  const settled = (await tx.query<{ r: string }>("select app.settle_order_sale($1) as r", [payment.order_id])).rows[0].r;

  if (settled === "unavailable") {
    await tx.query("update public.orders set payment_status = 'paid', updated_at = now() where id = $1", [payment.order_id]);
    await event(tx, input.storeId, payment.order_id, "needs_refund", null,
      "Payment arrived after the hold lapsed and the pieces had sold to someone else. The payment is being refunded.");
    return { status: "needs_refund", orderId: payment.order_id, providerPaymentId: input.providerPaymentId, amount: input.amount };
  }

  await tx.query(
    `update public.orders set payment_status = 'paid',
            status = case when status in ('pending', 'cancelled') then 'confirmed' else status end,
            reservation_expires_at = null, updated_at = now()
     where id = $1`,
    [payment.order_id],
  );
  await event(tx, input.storeId, payment.order_id, "payment_captured", "confirmed", "Payment received. Order confirmed.", payment.order_status);
  await notify(tx, input.storeId, "order_confirmation", payment.email, { orderId: payment.order_id });
  const owner = (await tx.query<{ e: string | null }>("select order_notification_email as e from public.store_settings where store_id = $1", [input.storeId])).rows[0]?.e;
  if (owner) await notify(tx, input.storeId, "new_order", owner, { orderId: payment.order_id });
  return { status: "paid", orderId: payment.order_id };
}

/** A failed attempt. The order keeps its hold so the shopper can try again until it lapses. */
export async function recordFailedPayment(tx: Tx, input: { storeId: string; providerOrderId: string; reason: string }) {
  const { rows } = await tx.query<{ order_id: string }>(
    `update public.payments set status = 'failed', error_reason = $3, updated_at = now()
     where store_id = $1 and provider = 'razorpay' and provider_order_id = $2 and status = 'created'
     returning order_id`,
    [input.storeId, input.providerOrderId, input.reason.slice(0, 500)],
  );
  if (rows[0]) {
    await tx.query("update public.orders set payment_status = 'failed', updated_at = now() where id = $1 and payment_status = 'pending'", [rows[0].order_id]);
    await event(tx, input.storeId, rows[0].order_id, "payment_failed", null, `Payment attempt failed: ${input.reason.slice(0, 200)}`);
  }
  return rows[0]?.order_id ?? null;
}

/**
 * Stores a provider webhook before it is processed. Returns false if this event
 * was already received, so re-deliveries are acknowledged without doing anything.
 */
export async function recordWebhook(
  tx: Tx,
  input: { storeId: string; provider: string; eventId: string; type: string; payload: unknown },
): Promise<boolean> {
  const { rows } = await tx.query(
    `insert into public.webhook_events (store_id, provider, event_id, event_type, payload)
     values ($1, $2, $3, $4, $5) on conflict (store_id, provider, event_id) do nothing returning id`,
    [input.storeId, input.provider, input.eventId, input.type, input.payload],
  );
  return rows.length > 0;
}

/** Links the provider's order to ours once it has been created, so payments can be matched. */
export async function attachProviderOrder(tx: Tx, input: { storeId: string; orderId: string; providerOrderId: string; amount: number }) {
  await tx.query(
    `insert into public.payments (store_id, order_id, provider, provider_order_id, amount, status)
     values ($1, $2, 'razorpay', $3, $4, 'created')`,
    [input.storeId, input.orderId, input.providerOrderId, input.amount],
  );
}

/**
 * Staff move an order to a new status. Stock follows: cancelling releases a hold
 * or puts sold pieces back on sale; a return puts them back on sale. Delivering a
 * cash-on-delivery order marks it paid. Returns false if the order was not in
 * `from` any more (someone else changed it first).
 */
export async function changeOrderStatusTx(
  tx: Tx,
  input: { storeId: string; orderId: string; from: string; to: string; actorUserId: string; note?: string; shipment?: { courier: string; trackingNumber: string; trackingUrl: string | null } },
): Promise<boolean> {
  const { rows } = await tx.query<{ email: string; payment_method: string; inventory_state: string }>(
    `update public.orders set status = $4, updated_at = now(),
            payment_status = case when $4 = 'delivered' and payment_method = 'cod' then 'paid' else payment_status end
     where id = $1 and store_id = $2 and status = $3
     returning email, payment_method, inventory_state`,
    [input.orderId, input.storeId, input.from, input.to],
  );
  const order = rows[0];
  if (!order) return false;

  if (input.to === "cancelled") {
    if (order.inventory_state === "reserved") await tx.query("select app.release_order($1, 'order cancelled')", [input.orderId]);
    if (order.inventory_state === "sold") await tx.query("select app.restock_order($1, 'order cancelled')", [input.orderId]);
  }
  if (input.to === "returned") await tx.query("select app.restock_order($1, 'returned by customer')", [input.orderId]);
  if (input.to === "shipped" && input.shipment) {
    await tx.query(
      `insert into public.shipments (store_id, order_id, provider, courier, tracking_number, tracking_url, status)
       values ($1, $2, 'manual', $3, $4, $5, 'in_transit')`,
      [input.storeId, input.orderId, input.shipment.courier, input.shipment.trackingNumber, input.shipment.trackingUrl],
    );
  }
  if (input.to === "delivered") {
    await tx.query("update public.shipments set status = 'delivered', updated_at = now() where order_id = $1 and store_id = $2", [input.orderId, input.storeId]);
  }

  const messages: Record<string, string> = {
    processing: "Being prepared.", packed: "Packed and ready to ship.", shipped: "Shipped.", delivered: "Delivered.",
    cancelled: "Cancelled.", returned: "Returned.", refunded: "Refunded.",
  };
  await tx.query(
    `insert into public.order_events (store_id, order_id, kind, from_status, to_status, message, actor_user_id)
     values ($1, $2, 'status_changed', $3, $4, $5, $6)`,
    [input.storeId, input.orderId, input.from, input.to, [messages[input.to] ?? input.to, input.note].filter(Boolean).join(" "), input.actorUserId],
  );
  if (["shipped", "delivered", "cancelled"].includes(input.to)) {
    await tx.query("insert into public.notification_outbox (store_id, kind, recipient, payload) values ($1, $2, $3, $4)",
      [input.storeId, `order_${input.to}`, order.email, { orderId: input.orderId }]);
  }
  return true;
}
