/** Order emails, rendered from data. Pure, so every message is unit tested. Plain text plus simple HTML. */
import { formatPaise } from "../money.ts";

export type EmailOrder = {
  storeName: string;
  storeUrl: string;
  orderUrl: string;
  number: number;
  total: number;
  paymentMethod: "razorpay" | "cod";
  items: { title: string; size: string; quantity: number; unitPrice: number }[];
  customerName: string;
  tracking?: { courier: string | null; number: string | null; url: string | null } | null;
};

export type Email = { subject: string; text: string; html: string };
export const EMAIL_KINDS = ["order_confirmation", "new_order", "order_shipped", "order_delivered", "order_cancelled"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function render(o: EmailOrder, subject: string, intro: string[], extra: string[] = []): Email {
  const lines = o.items.map((i) => `${i.title} (${i.size}${i.quantity > 1 ? ` × ${i.quantity}` : ""}): ${formatPaise(i.unitPrice * i.quantity)}`);
  const text = [...intro, "", ...lines, `Total: ${formatPaise(o.total)}`, ...extra, "", `View your order: ${o.orderUrl}`, "", o.storeName].join("\n");
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#18181b;max-width:560px;margin:0 auto;padding:24px">
${intro.map((p) => `<p>${escape(p)}</p>`).join("\n")}
<table style="width:100%;border-collapse:collapse">${o.items.map((i) => `<tr><td style="padding:6px 0">${escape(i.title)} (${escape(i.size)}${i.quantity > 1 ? ` × ${i.quantity}` : ""})</td><td style="text-align:right">${formatPaise(i.unitPrice * i.quantity)}</td></tr>`).join("")}
<tr><td style="padding:6px 0;border-top:1px solid #ddd"><strong>Total</strong></td><td style="text-align:right;border-top:1px solid #ddd"><strong>${formatPaise(o.total)}</strong></td></tr></table>
${extra.map((p) => `<p>${escape(p)}</p>`).join("\n")}
<p><a href="${escape(o.orderUrl)}">View your order</a></p>
<p style="color:#666">${escape(o.storeName)}</p></body></html>`;
  return { subject, text, html };
}

export function renderEmail(kind: EmailKind, o: EmailOrder): Email {
  const hi = `Hi ${o.customerName || "there"},`;
  switch (kind) {
    case "order_confirmation":
      return render(o, `Order #${o.number} confirmed: ${o.storeName}`, [hi, `Thanks for your order from ${o.storeName}. We'll email you again when it ships.`],
        o.paymentMethod === "cod" ? [`Please have ${formatPaise(o.total)} ready in cash when it arrives.`] : []);
    case "new_order":
      return render(o, `New order #${o.number}: ${formatPaise(o.total)}`, [`You have a new order on ${o.storeName}.`, `Paid by ${o.paymentMethod === "cod" ? "cash on delivery" : "online payment"}.`]);
    case "order_shipped": {
      const t = o.tracking;
      const tracking = t?.number ? [`${t.courier ?? "Courier"} tracking number: ${t.number}`, ...(t.url ? [`Track it: ${t.url}`] : [])] : [];
      return render(o, `Order #${o.number} is on its way`, [hi, "Your order has shipped."], tracking);
    }
    case "order_delivered":
      return render(o, `Order #${o.number} was delivered`, [hi, `Your order from ${o.storeName} was delivered. We hope you love it.`]);
    case "order_cancelled":
      return render(o, `Order #${o.number} was cancelled`, [hi, `Your order from ${o.storeName} was cancelled.`],
        o.paymentMethod === "razorpay" ? ["If you were charged, the store will refund you."] : []);
  }
}
