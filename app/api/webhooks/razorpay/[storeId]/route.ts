import { z } from "zod";
import { recordCapturedPayment, recordFailedPayment, recordWebhook, type PaymentOutcome } from "@/lib/commerce/checkout-core";
import { issueRefund } from "@/lib/commerce/refunds";
import { razorpayConfig } from "@/lib/payments/razorpay";
import { verifyWebhookSignature } from "@/lib/payments/razorpay-signature";
import { transaction } from "@/lib/server/db";

/**
 * Razorpay webhooks, one URL per store: /api/webhooks/razorpay/<store id>.
 * The signature is checked against that store's webhook secret before anything
 * is read. Recording the event and applying it happen in one transaction, so a
 * re-delivered event is a no-op and a failed one is retried by Razorpay.
 */
const payment = z.object({
  id: z.string(),
  order_id: z.string().nullable(),
  amount: z.number().int(),
  method: z.string().nullish(),
  error_description: z.string().nullish(),
});
const body = z.object({
  event: z.string(),
  payload: z.object({ payment: z.object({ entity: payment }).optional(), refund: z.object({ entity: z.object({ id: z.string(), status: z.string() }) }).optional() }),
});

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  if (!z.string().uuid().safeParse(storeId).success) return new Response("Unknown store", { status: 404 });

  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const eventId = request.headers.get("x-razorpay-event-id") ?? "";
  const config = await razorpayConfig(storeId);
  if (!config?.webhookSecret) return new Response("Webhooks are not set up for this store", { status: 404 });
  if (!verifyWebhookSignature(raw, signature, config.webhookSecret)) {
    console.warn("[webhook] Rejected Razorpay webhook with a bad signature", { storeId });
    return new Response("Invalid signature", { status: 401 });
  }

  const parsed = body.safeParse(JSON.parse(raw));
  if (!parsed.success || !eventId) return new Response("Unrecognised payload", { status: 400 });
  const { event, payload } = parsed.data;

  let outcome: PaymentOutcome | null = null;
  const fresh = await transaction(async (tx) => {
    const isNew = await recordWebhook(tx, { storeId, provider: "razorpay", eventId, type: event, payload: JSON.parse(raw) });
    if (!isNew) return false;
    const entity = payload.payment?.entity;
    if ((event === "payment.captured" || event === "order.paid") && entity?.order_id) {
      outcome = await recordCapturedPayment(tx, { storeId, providerOrderId: entity.order_id, providerPaymentId: entity.id, amount: entity.amount, method: entity.method });
    } else if (event === "payment.failed" && entity?.order_id) {
      await recordFailedPayment(tx, { storeId, providerOrderId: entity.order_id, reason: entity.error_description ?? "Payment failed" });
    } else if ((event === "refund.processed" || event === "refund.failed") && payload.refund) {
      await tx.query("update refunds set status = $3 where store_id = $1 and provider_refund_id = $2", [
        storeId, payload.refund.entity.id, event === "refund.processed" ? "processed" : "failed",
      ]);
    }
    await tx.query("update webhook_events set processed_at = now() where store_id = $1 and provider = 'razorpay' and event_id = $2", [storeId, eventId]);
    return true;
  });

  const settled = outcome as PaymentOutcome | null;
  if (settled?.status === "needs_refund") await issueRefund(storeId, settled.orderId, settled.providerPaymentId, settled.amount);
  return Response.json({ received: true, duplicate: !fresh });
}
