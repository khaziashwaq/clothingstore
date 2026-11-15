import { createHmac, timingSafeEqual } from "node:crypto";

/** Constant-time comparison of two hex HMAC digests. */
function same(expectedHex: string, receivedHex: string) {
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(/^[0-9a-f]+$/i.test(receivedHex) ? receivedHex : "", "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout callback: HMAC-SHA256 of "<order_id>|<payment_id>" with the key secret. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string) {
  return same(createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex"), signature);
}

/** Webhook: HMAC-SHA256 of the raw request body with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
  return same(createHmac("sha256", webhookSecret).update(rawBody).digest("hex"), signature);
}
