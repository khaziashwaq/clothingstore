"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { changeOrderStatusTx } from "@/lib/commerce/checkout-core";
import { canTransition, ORDER_STATUSES } from "@/lib/commerce/order-status";
import { razorpayConfig, refundRazorpayPayment } from "@/lib/payments/razorpay";
import { transaction } from "@/lib/server/db";
import { adminQuery, requireStaff } from "./access";

export type OrderActionState = { ok: boolean; message: string } | null;

const schema = z.object({
  orderId: z.string().uuid(),
  from: z.enum(ORDER_STATUSES),
  to: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).default(""),
  courier: z.string().trim().max(60).default(""),
  trackingNumber: z.string().trim().max(60).default(""),
  trackingUrl: z.union([z.literal(""), z.string().url().max(500)]).default(""),
});

export async function updateOrderStatus(_: OrderActionState, form: FormData): Promise<OrderActionState> {
  const staff = await requireStaff();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const input = parsed.data;

  // Read through RLS: proves this order belongs to this staff member's store.
  const [order] = await adminQuery((sql) =>
    sql<{ status: string; payment_method: string; payment_status: string; total: number }>(
      "select status, payment_method, payment_status, total::int from orders where id = $1", [input.orderId]),
  );
  if (!order) return { ok: false, message: "Order not found." };
  const paidOnline = order.payment_method === "razorpay" && order.payment_status === "paid";
  if (order.status !== input.from || !canTransition(input.from, input.to, paidOnline)) {
    return { ok: false, message: "This order has changed since you opened it. Reload and try again." };
  }
  if (input.to === "shipped" && (!input.courier || !input.trackingNumber)) {
    return { ok: false, message: "Add the courier and tracking number to mark it shipped." };
  }

  if (input.to === "refunded") {
    const config = await razorpayConfig(staff.store.id);
    const [payment] = await adminQuery((sql) =>
      sql<{ id: string; provider_payment_id: string; amount: number }>(
        "select id, provider_payment_id, amount::int from payments where order_id = $1 and status = 'captured' and provider = 'razorpay'", [input.orderId]),
    );
    if (!config || !payment) return { ok: false, message: "This store's Razorpay account isn't connected, so the refund can't be sent. Refund it from your Razorpay dashboard." };
    try {
      const refund = await refundRazorpayPayment(config, payment.provider_payment_id, payment.amount, `refund-${payment.id}`);
      await transaction((tx) => tx.query(
        `insert into refunds (store_id, payment_id, provider_refund_id, amount, status, reason) values ($1, $2, $3, $4, 'pending', $5)
         on conflict (provider_refund_id) do nothing`,
        [staff.store.id, payment.id, refund.id, payment.amount, input.note || "Refunded by the store"],
      ));
      await transaction((tx) => tx.query("update orders set payment_status = 'refunded' where id = $1 and store_id = $2", [input.orderId, staff.store.id]));
    } catch (error) {
      return { ok: false, message: `Razorpay didn't accept the refund: ${(error as Error).message}` };
    }
  }

  const changed = await transaction((tx) =>
    changeOrderStatusTx(tx, {
      storeId: staff.store.id, orderId: input.orderId, from: input.from, to: input.to, actorUserId: staff.userId, note: input.note,
      shipment: input.to === "shipped" ? { courier: input.courier, trackingNumber: input.trackingNumber, trackingUrl: input.trackingUrl || null } : undefined,
    }),
  );
  revalidatePath(`/admin/orders/${input.orderId}`);
  revalidatePath("/admin/orders");
  return changed ? { ok: true, message: "Order updated." } : { ok: false, message: "This order has changed since you opened it. Reload and try again." };
}
