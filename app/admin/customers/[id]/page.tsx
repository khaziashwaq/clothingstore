import Link from "next/link";
import { notFound } from "next/navigation";
import { adminQuery } from "@/lib/admin/access";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/order-labels";
import { formatPaise } from "@/lib/money";

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await adminQuery(async (sql) => {
    const [customer] = await sql<{ name: string; email: string; phone: string | null; user_id: string | null; created_at: Date }>("select name, email, phone, user_id, created_at from customers where id = $1", [id]);
    if (!customer) return null;
    const [orders, addresses] = await Promise.all([
      sql<{ id: string; number: number; status: string; total: number; payment_status: string; created_at: Date }>("select id, number, status, total::int, payment_status, created_at from orders where customer_id = $1 order by created_at desc", [id]),
      sql<{ name: string; line1: string; line2: string; city: string; state: string; postal_code: string; phone: string }>("select name, line1, line2, city, state, postal_code, phone from customer_addresses where customer_id = $1", [id]),
    ]);
    return { customer, orders, addresses };
  });
  if (!data) notFound();
  const { customer, orders, addresses } = data;
  const spent = orders.filter((o) => o.payment_status === "paid").reduce((s, o) => s + o.total, 0);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/customers" className="text-sm text-ink-soft underline underline-offset-4">Customers</Link>
        <h1 className="text-2xl font-bold">{customer.name || customer.email}</h1>
        <p><a href={`mailto:${customer.email}`} className="underline underline-offset-4">{customer.email}</a>{customer.phone ? ` · ${customer.phone}` : ""}</p>
        <p className="text-ink-soft">{customer.user_id ? "Has an account" : "Guest"}, first seen {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(customer.created_at))}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4"><span className="text-ink-soft">Orders</span><p className="text-2xl font-bold">{orders.length}</p></div>
        <div className="rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4"><span className="text-ink-soft">Spent</span><p className="text-2xl font-bold tabular-nums">{formatPaise(spent)}</p></div>
      </div>
      <section>
        <h2 className="mb-3 font-bold">Orders</h2>
        <ul className="flex flex-col divide-y divide-rule rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap justify-between gap-2 p-3">
              <Link href={`/admin/orders/${o.id}`} className="font-bold underline underline-offset-4">#{o.number}</Link>
              <span>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(o.created_at))}</span>
              <span>{ORDER_STATUS_LABELS[o.status]}</span>
              <span className="tabular-nums">{formatPaise(o.total)}</span>
            </li>
          ))}
          {!orders.length && <li className="p-3 text-ink-soft">No orders.</li>}
        </ul>
      </section>
      {addresses.length > 0 && (
        <section>
          <h2 className="mb-3 font-bold">Addresses</h2>
          {addresses.map((a, i) => <address key={i} className="mb-2 not-italic">{a.name}, {a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.postal_code} · {a.phone}</address>)}
        </section>
      )}
    </div>
  );
}
