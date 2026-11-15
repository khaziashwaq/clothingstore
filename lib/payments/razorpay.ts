import "server-only";
import { query } from "@/lib/server/db";
import { decryptSecret } from "@/lib/server/secrets";

/**
 * Razorpay over its REST API (no SDK). Each store brings its own account, so the
 * credentials are looked up per store and decrypted only for the call.
 */
export type RazorpayConfig = { keyId: string; keySecret: string; webhookSecret: string | null; mode: "test" | "live" };

const API = "https://api.razorpay.com/v1";

/** The store's Razorpay credentials, or null if online payment isn't set up. */
export async function razorpayConfig(storeId: string): Promise<RazorpayConfig | null> {
  const rows = await query<{ key_id: string | null; key_secret_ciphertext: string | null; webhook_secret_ciphertext: string | null; mode: "test" | "live" }>(
    "select key_id, key_secret_ciphertext, webhook_secret_ciphertext, mode from store_payment_configs where store_id = $1",
    [storeId],
  );
  const row = rows[0];
  if (!row?.key_id || !row.key_secret_ciphertext) return null;
  return {
    keyId: row.key_id,
    keySecret: decryptSecret(row.key_secret_ciphertext),
    webhookSecret: row.webhook_secret_ciphertext ? decryptSecret(row.webhook_secret_ciphertext) : null,
    mode: row.mode,
  };
}

async function call<T>(config: RazorpayConfig, path: string, body: unknown, idempotencyKey?: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`,
      "content-type": "application/json",
      ...(idempotencyKey ? { "x-razorpay-idempotency-key": idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: { description?: string; code?: string } };
  if (!response.ok) {
    throw new Error(`Razorpay ${path} failed (${response.status}): ${data.error?.description ?? data.error?.code ?? "no details"}`);
  }
  return data;
}

export function createRazorpayOrder(config: RazorpayConfig, input: { amount: number; receipt: string; notes: Record<string, string> }) {
  return call<{ id: string; amount: number; currency: string }>(config, "/orders", { amount: input.amount, currency: "INR", receipt: input.receipt, notes: input.notes });
}

export function refundRazorpayPayment(config: RazorpayConfig, paymentId: string, amount: number, idempotencyKey: string) {
  return call<{ id: string; status: string }>(config, `/payments/${encodeURIComponent(paymentId)}/refund`, { amount, speed: "normal" }, idempotencyKey);
}
