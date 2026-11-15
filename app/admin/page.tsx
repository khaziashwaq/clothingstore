import Link from "next/link";
import { overview } from "@/lib/admin/stats";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/orders";
import { formatPaise } from "@/lib/money";

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      <span className="text-ink-soft">{label}</span>
      <span className="text-2xl font-bold tabular-nums">{value}</span>
    </>
  );
  return href ? (
    <Link href={href} className="flex flex-col gap-1 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4 hover:border-ink">{body}</Link>
  ) : (
    <div className="flex flex-col gap-1 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">{body}</div>
  );
}

export default async function AdminOverview() {
  const { totals, trend, recent, best, lowStock } = await overview();
  const peak = Math.max(1, ...trend.map((d) => d.revenue));
  const last30 = trend.reduce((sum, d) => sum + d.revenue, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Overview</h1>
        <Link href="/admin/products/new" className="inline-flex min-h-10 items-center rounded-[var(--control-radius)] bg-accent px-4 font-bold text-accent-ink">Add a product</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total revenue" value={formatPaise(totals.revenue)} />
        <Stat label="Sales today" value={formatPaise(totals.today)} />
        <Stat label="Orders" value={String(totals.orders)} href="/admin/orders" />
        <Stat label="To fulfil" value={String(totals.pending)} href="/admin/orders?status=open" />
        <Stat label="Delivered" value={String(totals.completed)} href="/admin/orders?status=delivered" />
        <Stat label="Products listed" value={String(totals.listed)} href="/admin/products" />
        <Stat label="Pieces sold" value={String(totals.sold)} />
        <Stat label="Running low" value={String(lowStock.length)} href="/admin/products?stock=low" />
      </div>

      <section className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
        <h2 className="font-bold">Sales, last 30 days: {formatPaise(last30)}</h2>
        <div className="mt-4 flex h-32 items-end gap-1" role="img" aria-label={`Daily sales for the last 30 days, totalling ${formatPaise(last30)}`}>
          {trend.map((d) => (
            <div key={d.day} title={`${d.day}: ${formatPaise(d.revenue)}`} className="flex-1 rounded-t bg-accent" style={{ height: `${Math.max(2, (d.revenue / peak) * 100)}%`, opacity: d.revenue ? 1 : 0.2 }} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-3 font-bold">Recent orders</h2>
          {recent.length ? (
            <table className="w-full border-collapse overflow-hidden rounded-[var(--card-radius)] bg-paper-raised text-left">
              <thead className="text-sm text-ink-soft"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th></tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-t border-rule">
                    <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-bold underline underline-offset-4">#{o.number}</Link></td>
                    <td className="p-3">{o.email}</td>
                    <td className="p-3">{ORDER_STATUS_LABELS[o.status] ?? o.status}</td>
                    <td className="p-3 text-right tabular-nums">{formatPaise(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-ink-soft">No orders yet. They'll appear here as soon as someone buys.</p>}
        </section>
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="mb-3 font-bold">Best sellers</h2>
            {best.length ? <ol className="flex flex-col gap-2">{best.map((b) => <li key={b.slug} className="flex justify-between gap-3"><span>{b.title}</span><span className="tabular-nums text-ink-soft">{b.sold} sold</span></li>)}</ol> : <p className="text-ink-soft">Nothing sold yet.</p>}
          </section>
          <section>
            <h2 className="mb-3 font-bold">Running low</h2>
            {lowStock.length ? <ul className="flex flex-col gap-2">{lowStock.map((l) => <li key={`${l.id}-${l.size}`}><Link href={`/admin/products/${l.id}`} className="underline underline-offset-4">{l.title}</Link> <span className="text-ink-soft">({l.size}: {l.available} left)</span></li>)}</ul> : <p className="text-ink-soft">Multi-unit stock is healthy.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
