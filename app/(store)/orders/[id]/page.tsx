import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ORDER_STATUS_LABELS, viewOrder } from "@/lib/commerce/orders";
import { formatPaise } from "@/lib/money";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const CLOSED = ["cancelled", "returned", "refunded"];

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> };

export default async function OrderPage({ params, searchParams }: PageProps) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const order = await viewOrder(id, t);
  if (!order) notFound();
  const fresh = Date.now() - new Date(order.created_at).getTime() < 30 * 60_000;
  const a = order.shipping_address;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 pt-10 md:px-8">
      <header className="flex flex-col gap-2">
        {fresh && order.status !== "pending" && order.status !== "cancelled" && <p className="text-lg">Thank you. We've emailed a confirmation to {order.email}.</p>}
        <h1 className="display text-5xl">Order #{order.number}</h1>
        <p className="text-xl font-bold">{ORDER_STATUS_LABELS[order.status] ?? order.status}</p>
        {/* A closed order owes nothing, whatever its payment record still says. */}
        {order.payment_method === "cod" && order.payment_status === "cod_due" && !CLOSED.includes(order.status) && <p>Pay {formatPaise(order.total)} in cash when it arrives.</p>}
        {order.status === "cancelled" && <p>This order was cancelled. {order.payment_status === "paid" ? "Your payment will be refunded to the way you paid." : "Nothing is owed."}</p>}
        {order.status === "pending" && <p>We haven't received your payment yet. If you paid, this updates within a few minutes.</p>}
      </header>

      {order.shipments.map((s, i) => (
        <section key={i} className="rounded-[var(--card-radius)] border border-rule p-4">
          <h2 className="font-bold">Shipment</h2>
          <p>{s.courier ?? "Courier"}{s.tracking_number ? `, tracking number ${s.tracking_number}` : ""}</p>
          {s.tracking_url && <a href={s.tracking_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Track your parcel</a>}
        </section>
      ))}

      <section>
        <h2 className="display mb-4 text-2xl">Items</h2>
        <ul className="flex flex-col divide-y divide-rule border-y border-rule">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4 py-3">
              <span>{item.title} <span className="text-ink-soft">({item.size}{item.quantity > 1 ? ` × ${item.quantity}` : ""})</span></span>
              <span className="tabular-nums">{formatPaise(item.unit_price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1">
          <dt>Subtotal</dt><dd className="text-right tabular-nums">{formatPaise(order.subtotal)}</dd>
          {order.discount > 0 && (<><dt>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</dt><dd className="text-right tabular-nums">−{formatPaise(order.discount)}</dd></>)}
          <dt>Shipping</dt><dd className="text-right tabular-nums">{order.shipping ? formatPaise(order.shipping) : "Free"}</dd>
          <dt className="font-bold">Total</dt><dd className="text-right font-bold tabular-nums">{formatPaise(order.total)}</dd>
        </dl>
      </section>

      <section>
        <h2 className="display mb-2 text-2xl">Delivering to</h2>
        <address className="not-italic">{a.name}<br />{a.line1}{a.line2 ? <><br />{a.line2}</> : null}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</address>
      </section>

      <section>
        <h2 className="display mb-4 text-2xl">History</h2>
        <ol className="flex flex-col gap-3">
          {order.events.map((e, i) => (
            <li key={i} className="grid grid-cols-[auto_1fr] gap-4">
              <time className="text-ink-soft tabular-nums" dateTime={new Date(e.created_at).toISOString()}>
                {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(e.created_at))}
              </time>
              <span>{e.message}</span>
            </li>
          ))}
        </ol>
      </section>
      <Link href="/shop" className="underline underline-offset-4">Keep shopping</Link>
    </div>
  );
}
