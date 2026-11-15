import Link from "next/link";
import { adminQuery } from "@/lib/admin/access";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/order-labels";
import { formatPaise } from "@/lib/money";

export const metadata = { title: "Orders" };
type PageProps = { searchParams: Promise<{ status?: string; q?: string }> };
const PAYMENT = { pending: "Awaiting payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded", partially_refunded: "Partly refunded", cod_due: "Cash on delivery" } as Record<string, string>;

export default async function AdminOrders({ searchParams }: PageProps) {
  const { status = "", q = "" } = await searchParams;
  const filter = status === "open" ? ["confirmed", "processing", "packed"] : status in ORDER_STATUS_LABELS ? [status] : null;
  const rows = await adminQuery((sql, { store }) =>
    sql<{ id: string; number: number; email: string; name: string; status: string; payment_status: string; total: number; created_at: Date }>(
      `select id, number, email, shipping_address->>'name' as name, status, payment_status, total::int, created_at
       from orders where store_id = $1
         and ($2::text[] is null or status = any($2))
         and ($3 = '' or email ilike '%' || $3 || '%' or number::text = $3 or shipping_address->>'name' ilike '%' || $3 || '%')
       order by created_at desc limit 200`,
      [store.id, filter, q.trim().slice(0, 100)],
    ),
  );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Orders</h1>
      <form className="flex flex-wrap gap-2" aria-label="Filter orders">
        <input type="search" name="q" defaultValue={q} placeholder="Order number, name or email" aria-label="Search orders" className="min-h-10 flex-1 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3" />
        <select name="status" defaultValue={status} aria-label="Status" className="min-h-10 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-2">
          <option value="">All orders</option><option value="open">To fulfil</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button type="submit" className="min-h-10 rounded-[var(--control-radius)] border border-ink px-4 font-bold">Filter</button>
      </form>
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-ink-soft"><tr><th className="p-3">Order</th><th className="p-3">Date</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3">Payment</th><th className="p-3 text-right">Total</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-t border-rule">
                  <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-bold underline underline-offset-4">#{o.number}</Link></td>
                  <td className="p-3 whitespace-nowrap">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(o.created_at))}</td>
                  <td className="p-3">{o.name}<span className="block text-sm text-ink-soft">{o.email}</span></td>
                  <td className="p-3">{ORDER_STATUS_LABELS[o.status]}</td>
                  <td className="p-3">{PAYMENT[o.payment_status] ?? o.payment_status}</td>
                  <td className="p-3 text-right tabular-nums">{formatPaise(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-ink-soft">No orders match.</p>}
    </div>
  );
}
