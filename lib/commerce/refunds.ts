import "server-only";
import { razorpayConfig, refundRazorpayPayment } from "@/lib/payments/razorpay";
import { transaction } from "@/lib/server/db";

// Server-only on purpose: it must never be reachable as a server action.
/** Refunds a payment through Razorpay and records it. The refund row's unique id makes this safe to repeat. */
export async function issueRefund(storeId: string, orderId: string, providerPaymentId: string, amount: number) {
  const config = await razorpayConfig(storeId);
  if (!config) return;
  const payment = (await transaction((tx) => tx.query<{ id: string }>(
    "select id from payments where store_id = $1 and order_id = $2 and provider_payment_id = $3",
    [storeId, orderId, providerPaymentId],
  ))).rows[0];
  if (!payment) return;
  try {
    const refund = await refundRazorpayPayment(config, providerPaymentId, amount, `refund-${payment.id}`);
    await transaction(async (tx) => {
      await tx.query(
        `insert into refunds (store_id, payment_id, provider_refund_id, amount, status, reason)
         values ($1, $2, $3, $4, 'pending', 'Paid after the hold lapsed; pieces had sold')
         on conflict (provider_refund_id) do nothing`,
        [storeId, payment.id, refund.id, amount],
      );
      await tx.query("update orders set payment_status = 'refunded', status = 'refunded', updated_at = now() where id = $1 and store_id = $2", [orderId, storeId]);
      await tx.query(
        `insert into order_events (store_id, order_id, kind, to_status, message) values ($1, $2, 'refund_started', 'refunded', 'Full refund started with Razorpay.')`,
        [storeId, orderId],
      );
    });
  } catch (error) {
    console.error("[refund] Automatic refund failed; the store must refund manually", { storeId, orderId, error: (error as Error).message });
  }
}
