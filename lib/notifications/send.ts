import "server-only";
import { orderLinkToken } from "@/lib/commerce/order-link";
import { query, transaction } from "@/lib/server/db";
import { EMAIL_KINDS, renderEmail, type Email, type EmailKind, type EmailOrder } from "./templates";

/**
 * Sends queued emails from notification_outbox. The provider is chosen by env:
 *   RESEND_API_KEY + EMAIL_FROM   → Resend
 *   neither, in development        → written to the server log and marked sent
 *   neither, in production         → left queued, so nothing is lost before a provider is set up
 */
type Sender = (to: string, email: Email, replyTo: string | null, idempotencyKey: string) => Promise<void>;

function sender(): Sender | null {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (key && from) {
    return async (to, email, replyTo, idempotencyKey) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({ from, to: [to], subject: email.subject, html: email.html, text: email.text, ...(replyTo ? { reply_to: replyTo } : {}) }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 200)}`);
    };
  }
  if (process.env.NODE_ENV !== "production") {
    return async (to, email) => console.info(`[email:dev] to=${to} subject="${email.subject}"`);
  }
  return null;
}

async function orderEmail(storeId: string, orderId: string): Promise<{ order: EmailOrder; replyTo: string | null } | null> {
  const [row] = await query<{ number: number; total: number; payment_method: "razorpay" | "cod"; name: string; store_name: string; slug: string; custom_domain: string | null; reply_to: string | null }>(
    `select o.number, o.total::int, o.payment_method, o.shipping_address->>'name' as name, s.name as store_name, s.slug, s.custom_domain,
            st.contact->>'email' as reply_to
     from orders o join stores s on s.id = o.store_id join store_settings st on st.store_id = s.id
     where o.id = $1 and o.store_id = $2`,
    [orderId, storeId],
  );
  if (!row) return null;
  const [items, [tracking]] = await Promise.all([
    query<{ title: string; size: string; quantity: number; unit_price: number }>("select title, size, quantity, unit_price::int from order_items where order_id = $1", [orderId]),
    query<{ courier: string | null; tracking_number: string | null; tracking_url: string | null }>("select courier, tracking_number, tracking_url from shipments where order_id = $1 order by created_at desc limit 1", [orderId]),
  ]);
  const host = row.custom_domain ?? `${row.slug}.${process.env.PLATFORM_DOMAIN ?? "localhost"}`;
  const storeUrl = `https://${host}`;
  return {
    replyTo: row.reply_to,
    order: {
      storeName: row.store_name, storeUrl, orderUrl: `${storeUrl}/orders/${orderId}?t=${orderLinkToken(orderId)}`,
      number: row.number, total: row.total, paymentMethod: row.payment_method, customerName: row.name,
      items: items.map((i) => ({ title: i.title, size: i.size, quantity: i.quantity, unitPrice: i.unit_price })),
      tracking: tracking ? { courier: tracking.courier, number: tracking.tracking_number, url: tracking.tracking_url } : null,
    },
  };
}

const MAX_ATTEMPTS = 5;

/** Sends up to `limit` queued emails. Safe to run from several workers: each row is claimed once. */
export async function sendQueuedEmails(limit = 25) {
  const send = sender();
  if (!send) return { sent: 0, failed: 0, skipped: "no email provider configured" };
  const claimed = await transaction((tx) => tx.query<{ id: string; store_id: string; kind: string; recipient: string; payload: { orderId?: string } }>(
    `update notification_outbox set attempts = attempts + 1
     where id in (select id from notification_outbox where status = 'pending' and attempts < $1 order by created_at limit $2 for update skip locked)
     returning id, store_id, kind, recipient, payload`,
    [MAX_ATTEMPTS, limit],
  ));
  let sent = 0;
  let failed = 0;
  for (const job of claimed.rows) {
    try {
      if (!(EMAIL_KINDS as readonly string[]).includes(job.kind) || !job.payload.orderId) throw new Error(`Unknown email kind ${job.kind}`);
      const data = await orderEmail(job.store_id, job.payload.orderId);
      if (!data) throw new Error("Order not found");
      await send(job.recipient, renderEmail(job.kind as EmailKind, data.order), data.replyTo, `outbox-${job.id}`);
      await query("update notification_outbox set status = 'sent', sent_at = now(), last_error = null where id = $1", [job.id]);
      sent++;
    } catch (error) {
      failed++;
      await query(
        `update notification_outbox set last_error = $2, status = case when attempts >= $3 then 'failed' else 'pending' end where id = $1`,
        [job.id, (error as Error).message.slice(0, 500), MAX_ATTEMPTS],
      );
      console.error("[email] Send failed", { id: job.id, kind: job.kind, error: (error as Error).message });
    }
  }
  return { sent, failed };
}
