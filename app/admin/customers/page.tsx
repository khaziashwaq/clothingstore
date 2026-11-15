import Link from "next/link";
import { adminQuery } from "@/lib/admin/access";
import { formatPaise } from "@/lib/money";

export const metadata = { title: "Customers" };

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const rows = await adminQuery((sql, { store }) =>
    sql<{ id: string; name: string; email: string; phone: string | null; orders: number; spent: number; last: Date | null; account: boolean }>(
      `select c.id, c.name, c.email, c.phone, c.user_id is not null as account,
              count(o.id)::int as orders,
              coalesce(sum(o.total) filter (where o.payment_status = 'paid'), 0)::int as spent,
              max(o.created_at) as last
       from customers c left join orders o on o.customer_id = c.id
       where c.store_id = $1 and ($2 = '' or c.email ilike '%' || $2 || '%' or c.name ilike '%' || $2 || '%' or c.phone = $2)
       group by c.id order by max(o.created_at) desc nulls last, c.created_at desc limit 200`,
      [store.id, q.trim().slice(0, 100)],
    ),
  );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Customers</h1>
      <form className="flex gap-2"><input type="search" name="q" defaultValue={q} placeholder="Name, email or phone" aria-label="Search customers" className="min-h-10 flex-1 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3" /><button className="min-h-10 rounded-[var(--control-radius)] border border-ink px-4 font-bold">Search</button></form>
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-ink-soft"><tr><th className="p-3">Customer</th><th className="p-3">Phone</th><th className="p-3 text-right">Orders</th><th className="p-3 text-right">Spent</th><th className="p-3">Last order</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-rule">
                  <td className="p-3"><Link href={`/admin/customers/${c.id}`} className="font-bold underline underline-offset-4">{c.name || c.email}</Link><span className="block text-sm text-ink-soft">{c.email}{c.account ? "" : " (guest)"}</span></td>
                  <td className="p-3">{c.phone ?? ""}</td>
                  <td className="p-3 text-right tabular-nums">{c.orders}</td>
                  <td className="p-3 text-right tabular-nums">{formatPaise(c.spent)}</td>
                  <td className="p-3">{c.last ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(c.last)) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-ink-soft">No customers yet.</p>}
    </div>
  );
}
