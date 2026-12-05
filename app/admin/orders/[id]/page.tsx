import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { adminQuery } from "@/lib/admin/access";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/order-labels";
import { nextStatuses, type OrderStatus } from "@/lib/commerce/order-status";
import { formatPaise } from "@/lib/money";

type PageProps = { params: Promise<{ id: string }> };

/** A cash-on-delivery record stays "created" until delivery; say what that means for this order. */
function codLabel(payment: { provider: string; status: string }, orderStatus: string) {
  if (payment.provider !== "cod" || payment.status !== "created") return payment.status;
  return ["cancelled", "returned", "refunded"].includes(orderStatus) ? "not collected, order closed" : "to collect on delivery";
}

export default async function AdminOrder({ params }: PageProps) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await adminQuery(async (sql) => {
    const [order] = await sql<{ id: string; number: number; status: OrderStatus; payment_method: string; payment_status: string; email: string; phone: string; customer_id: string | null; shipping_address: Record<string, string>; subtotal: number; discount: number; shipping: number; total: number; coupon_code: string | null; created_at: Date }>(
      "select id, number, status, payment_method, payment_status, email, phone, customer_id, shipping_address, subtotal::int, discount::int, shipping::int, total::int, coupon_code, created_at from orders where id = $1", [id]);
    if (!order) return null;
    const [items, events, payments, shipments] = await Promise.all([
      sql<{ title: string; size: string; quantity: number; unit_price: number; product_id: string | null }>("select title, size, quantity, unit_price::int, product_id from order_items where order_id = $1", [id]),
      sql<{ kind: string; message: string; created_at: Date }>("select kind, message, created_at from order_events where order_id = $1 order by id", [id]),
      sql<{ provider: string; status: string; provider_payment_id: string | null; method: string | null; amount: number }>("select provider, status, provider_payment_id, method, amount::int from payments where order_id = $1 order by created_at", [id]),
      sql<{ courier: string | null; tracking_number: string | null; status: string }>("select courier, tracking_number, status from shipments where order_id = $1", [id]),
    ]);
    return { order, items, events, payments, shipments };
  });
  if (!data) notFound();
  const { order, items, events, payments, shipments } = data;
  const a = order.shipping_address;
  const next = nextStatuses(order.status, order.payment_method === "razorpay" && order.payment_status === "paid");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-ink-soft underline underline-offset-4">Orders</Link>
        <h1 className="text-2xl font-bold">Order #{order.number}: {ORDER_STATUS_LABELS[order.status]}</h1>
        <p className="text-ink-soft">{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeStyle: "short" }).format(new Date(order.created_at))}</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-6">
          <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
            <h2 className="mb-3 font-bold">Items</h2>
            <ul className="flex flex-col gap-2">
              {items.map((item, i) => (
                <li key={i} className="flex justify-between gap-4">
                  <span>{item.product_id ? <Link href={`/admin/products/${item.product_id}`} className="underline underline-offset-4">{item.title}</Link> : item.title} <span className="text-ink-soft">({item.size} × {item.quantity})</span></span>
                  <span className="tabular-nums">{formatPaise(item.unit_price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1 border-t border-rule pt-3">
              <dt>Subtotal</dt><dd className="text-right tabular-nums">{formatPaise(order.subtotal)}</dd>
              {order.discount > 0 && (<><dt>Discount ({order.coupon_code})</dt><dd className="text-right tabular-nums">−{formatPaise(order.discount)}</dd></>)}
              <dt>Shipping</dt><dd className="text-right tabular-nums">{formatPaise(order.shipping)}</dd>
              <dt className="font-bold">Total</dt><dd className="text-right font-bold tabular-nums">{formatPaise(order.total)}</dd>
            </dl>
          </section>
          <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
            <h2 className="mb-3 font-bold">Activity</h2>
            <ol className="flex flex-col gap-2">
              {events.map((e, i) => (
                <li key={i} className="grid grid-cols-[auto_1fr] gap-4">
                  <time className="text-ink-soft tabular-nums">{new Intl.DateTimeFormat("en-IN", { dateStyle: "short", timeStyle: "short" }).format(new Date(e.created_at))}</time>
                  <span>{e.message}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="flex flex-col gap-6">
          <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
            <h2 className="mb-3 font-bold">Update</h2>
            <OrderStatusForm orderId={order.id} status={order.status} next={next} />
          </section>
          <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
            <h2 className="mb-2 font-bold">Customer</h2>
            <p>{a.name}</p>
            <p><a href={`mailto:${order.email}`} className="underline underline-offset-4">{order.email}</a></p>
            <p><a href={`tel:+91${order.phone}`} className="underline underline-offset-4">{order.phone}</a></p>
            {order.customer_id && <Link href={`/admin/customers/${order.customer_id}`} className="text-sm underline underline-offset-4">Customer history</Link>}
            <h3 className="mt-4 font-bold">Ship to</h3>
            <address className="not-italic">{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.postalCode}</address>
          </section>
          <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
            <h2 className="mb-2 font-bold">Payment</h2>
            {payments.map((p, i) => <p key={i}>{p.provider === "cod" ? "Cash on delivery" : `Razorpay${p.method ? `, ${p.method}` : ""}`}: {codLabel(p, order.status)} ({formatPaise(p.amount)}){p.provider_payment_id ? <span className="block text-sm text-ink-soft">{p.provider_payment_id}</span> : null}</p>)}
            {shipments.map((s, i) => <p key={i} className="mt-2">Shipment: {s.courier} {s.tracking_number} ({s.status})</p>)}
          </section>
        </div>
      </div>
    </div>
  );
}
