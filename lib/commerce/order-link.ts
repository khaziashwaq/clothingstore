import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Lets a guest open their own order page from the confirmation screen or email
 * without an account: the link carries an HMAC of the order id under APP_SECRET.
 */
function secret() {
  const value = process.env.APP_SECRET;
  if (!value || value.length < 32) throw new Error("APP_SECRET must be set (openssl rand -base64 32).");
  return value;
}

export const orderLinkToken = (orderId: string, key = secret()) =>
  createHmac("sha256", key).update(`order:${orderId}`).digest("base64url").slice(0, 32);

export function isValidOrderLink(orderId: string, token: string | undefined, key = secret()) {
  if (!token) return false;
  const expected = Buffer.from(orderLinkToken(orderId, key));
  const received = Buffer.from(token);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
