"use server";

import { z } from "zod";
import { currentCustomer } from "@/lib/commerce/customers";
import { orderLinkToken } from "@/lib/commerce/order-link";
import { issueRefund } from "@/lib/commerce/refunds";
import { createRazorpayOrder, razorpayConfig } from "@/lib/payments/razorpay";
import { verifyPaymentSignature } from "@/lib/payments/razorpay-signature";
import { transaction } from "@/lib/server/db";
import { currentStore } from "@/lib/server/request";
import { attachProviderOrder, isOutOfStock, loadCoupon, placeOrderTx, priceLines, recordCapturedPayment } from "./checkout-core";
import { COUPON_MESSAGES, computeTotals, couponProblem } from "./pricing";

const lines = z
  .array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(10) }))
  .max(50);

export type QuoteLine = { variantId: string; productId: string; title: string; size: string; image: string | null; price: number; quantity: number; available: number };
export type Quote = {
  lines: QuoteLine[];
  unavailable: string[];
  totals: { subtotal: number; discount: number; shipping: number; total: number };
  couponMessage: string | null;
  codEnabled: boolean;
  onlinePayment: boolean;
};

/** Live prices and stock for the bag, from the database. Nothing is reserved. */
export async function quoteCart(input: unknown, couponCode?: string): Promise<Quote | null> {
  const parsed = lines.safeParse(input);
  const store = await currentStore();
  if (!parsed.success || !store) return null;

  const [result, payments] = await Promise.all([
    transaction(async (tx) => {
      const { priced, unavailable } = await priceLines(tx, store.id, parsed.data);
      const settings = (await tx.query<{ shipping: { flat_rate?: number; free_over?: number | null }; cod_enabled: boolean }>(
        "select shipping, cod_enabled from store_settings where store_id = $1", [store.id])).rows[0];
      const priceable = priced.filter((l) => !unavailable.includes(l.variant_id));
      const pricedLines = priceable.map((l) => ({ productId: l.product_id, unitPrice: l.price, quantity: l.quantity }));
      let coupon = null;
      let couponMessage: string | null = null;
      if (couponCode?.trim()) {
        coupon = await loadCoupon(tx, store.id, couponCode);
        const problem = coupon ? couponProblem(coupon, pricedLines, new Date()) : null;
        couponMessage = !coupon ? "That code isn't valid." : problem ? COUPON_MESSAGES[problem] : null;
      }
      const shipping = { flat_rate: settings?.shipping.flat_rate ?? 0, free_over: settings?.shipping.free_over ?? null };
      return {
        lines: priced.map((l) => ({ variantId: l.variant_id, productId: l.product_id, title: l.title, size: l.size, image: l.image, price: l.price, quantity: l.quantity, available: l.available })),
        unavailable,
        totals: computeTotals(pricedLines, shipping, coupon),
        couponMessage,
        codEnabled: Boolean(settings?.cod_enabled),
      };
    }),
    razorpayConfig(store.id).then(Boolean).catch(() => false),
  ]);
  return { ...result, onlinePayment: payments };
}

const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit Indian mobile number."),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).default(""),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code."),
  paymentMethod: z.enum(["razorpay", "cod"]),
  couponCode: z.string().trim().max(32).optional(),
  lines,
});

export type CheckoutResult =
  | { ok: true; kind: "cod"; redirect: string }
  | { ok: true; kind: "razorpay"; keyId: string; providerOrderId: string; amount: number; storeName: string; prefill: { name: string; email: string; contact: string } }
  | { ok: false; message: string; fieldErrors?: Record<string, string>; unavailable?: string[] };

const NOT_CONFIGURED = "Online payment isn't set up for this store yet. Choose cash on delivery, or contact the store.";

export async function placeOrder(input: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, message: "Check the highlighted details.", fieldErrors };
  }
  const data = parsed.data;
  const store = await currentStore();
  if (!store || store.status !== "active") return { ok: false, message: "This store isn't taking orders right now." };

  const razorpay = data.paymentMethod === "razorpay" ? await razorpayConfig(store.id) : null;
  if (data.paymentMethod === "razorpay" && !razorpay) return { ok: false, message: NOT_CONFIGURED };

  const signedIn = await currentCustomer();
  let placed;
  try {
    placed = await transaction(async (tx) => {
      // Guests get a customer record by email; one that belongs to an account is left alone.
      const customerId = signedIn?.customerId ?? (
        await tx.query<{ id: string }>(
          `insert into customers (store_id, email, name, phone) values ($1, $2, $3, $4)
           on conflict (store_id, email) do update set phone = excluded.phone where customers.user_id is null
           returning id`,
          [store.id, data.email, data.name, data.phone],
        )
      ).rows[0]?.id ?? null;

      const result = await placeOrderTx(tx, {
        storeId: store.id,
        customerId,
        email: data.email,
        address: { name: data.name, phone: data.phone, line1: data.line1, line2: data.line2, city: data.city, state: data.state, postalCode: data.postalCode },
        paymentMethod: data.paymentMethod,
        couponCode: data.couponCode || null,
        lines: data.lines,
      });
      if (!result.ok) throw Object.assign(new Error("order_rejected"), { result });
      return result;
    });
  } catch (error) {
    if (isOutOfStock(error)) {
      return { ok: false, message: "Someone just bought a piece in your bag. It's been marked below.", unavailable: error.detail ? [error.detail] : [] };
    }
    const rejected = (error as { result?: Awaited<ReturnType<typeof placeOrderTx>> }).result;
    if (rejected && !rejected.ok) {
      if (rejected.reason === "unavailable") return { ok: false, message: "Some pieces in your bag are no longer available. They're marked below.", unavailable: rejected.variantIds };
      if (rejected.reason === "coupon") return { ok: false, message: rejected.problem === "not_found" ? "That code isn't valid." : COUPON_MESSAGES[rejected.problem], fieldErrors: { couponCode: "Check this code." } };
      if (rejected.reason === "cod_disabled") return { ok: false, message: "Cash on delivery isn't available for this store." };
      return { ok: false, message: "Your bag is empty." };
    }
    throw error;
  }

  if (placed.paymentMethod === "cod") {
    return { ok: true, kind: "cod", redirect: `/orders/${placed.orderId}?t=${orderLinkToken(placed.orderId)}` };
  }

  // Online payment: create the Razorpay order outside the database transaction.
  try {
    const providerOrder = await createRazorpayOrder(razorpay!, {
      amount: placed.total,
      receipt: `${store.slug}-${placed.number}`,
      notes: { store_id: store.id, order_id: placed.orderId },
    });
    await transaction((tx) => attachProviderOrder(tx, { storeId: store.id, orderId: placed.orderId, providerOrderId: providerOrder.id, amount: placed.total }));
    return {
      ok: true,
      kind: "razorpay",
      keyId: razorpay!.keyId,
      providerOrderId: providerOrder.id,
      amount: placed.total,
      storeName: store.name,
      prefill: { name: data.name, email: data.email, contact: data.phone },
    };
  } catch (error) {
    console.error("[checkout] Razorpay order creation failed", { storeId: store.id, orderId: placed.orderId, error: (error as Error).message });
    await transaction(async (tx) => {
      await tx.query("select app.release_order($1, 'payment could not start')", [placed.orderId]);
      await tx.query("update orders set status = 'cancelled', updated_at = now() where id = $1 and store_id = $2", [placed.orderId, store.id]);
    });
    return { ok: false, message: "We couldn't start the payment. Nothing was charged. Try again in a moment." };
  }
}

const confirmation = z.object({
  providerOrderId: z.string().min(1).max(64),
  paymentId: z.string().min(1).max(64),
  signature: z.string().min(1).max(256),
});

/**
 * Called by the browser after Razorpay's checkout succeeds. The signature is
 * checked here with the store's secret; nothing the browser says is trusted
 * without it. The webhook confirms the same payment independently.
 */
export async function confirmRazorpayPayment(input: unknown): Promise<{ ok: true; redirect: string } | { ok: false; message: string }> {
  const parsed = confirmation.safeParse(input);
  const store = await currentStore();
  if (!parsed.success || !store) return { ok: false, message: "We couldn't confirm that payment." };
  const config = await razorpayConfig(store.id);
  if (!config || !verifyPaymentSignature(parsed.data.providerOrderId, parsed.data.paymentId, parsed.data.signature, config.keySecret)) {
    console.warn("[checkout] Rejected payment confirmation with a bad signature", { storeId: store.id, providerOrderId: parsed.data.providerOrderId });
    return { ok: false, message: "We couldn't verify that payment. If you were charged, it will be refunded automatically." };
  }

  const amount = (await transaction((tx) => tx.query<{ amount: string }>(
    "select amount from payments where store_id = $1 and provider = 'razorpay' and provider_order_id = $2",
    [store.id, parsed.data.providerOrderId],
  ))).rows[0]?.amount;
  if (!amount) return { ok: false, message: "We couldn't find that order." };

  const outcome = await transaction((tx) =>
    recordCapturedPayment(tx, { storeId: store.id, providerOrderId: parsed.data.providerOrderId, providerPaymentId: parsed.data.paymentId, amount: Number(amount) }),
  );
  if (outcome.status === "needs_refund") await issueRefund(store.id, outcome.orderId, outcome.providerPaymentId, outcome.amount);
  if (outcome.status === "paid" || outcome.status === "already_paid" || outcome.status === "needs_refund") {
    return { ok: true, redirect: `/orders/${outcome.orderId}?t=${orderLinkToken(outcome.orderId)}` };
  }
  return { ok: false, message: "That payment didn't match your order. Contact the store if you were charged." };
}
