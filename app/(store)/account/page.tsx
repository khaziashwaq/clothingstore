import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AddressForm } from "@/components/store/AddressForm";
import { auth } from "@/lib/auth/server";
import { currentCustomer } from "@/lib/commerce/customers";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/orders";
import { formatPaise } from "@/lib/money";
import { storeQuery } from "@/lib/server/request";
import { deleteAddress, signOut } from "@/lib/storefront/account-actions";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  if (!(await getStorefront())) notFound();
  const { data } = await auth.getSession();
  if (!data?.user) redirect("/auth/sign-in?redirectTo=/account");
  const customer = await currentCustomer();
  const verified = Boolean(data.user.emailVerified);

  const [orders, addresses] = customer
    ? await storeQuery((sql) => Promise.all([
        sql<{ id: string; number: number; status: string; total: number; created_at: Date }>(
          "select id, number, status, total::int, created_at from orders where customer_id = $1 order by created_at desc limit 50", [customer.customerId]),
        sql<{ id: string; name: string; line1: string; city: string; postal_code: string; is_default: boolean }>(
          "select id, name, line1, city, postal_code, is_default from customer_addresses where customer_id = $1 order by is_default desc", [customer.customerId]),
      ]))
    : [[], []];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-12 px-4 pt-10 md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl">Hi, {data.user.name || "there"}</h1>
          <p className="text-ink-soft">{data.user.email}</p>
        </div>
        <form action={signOut}><button type="submit" className="min-h-11 underline underline-offset-4">Sign out</button></form>
      </header>

      {!verified && (
        <p className="rounded-[var(--card-radius)] border-2 border-ink p-4">
          Verify your email to see orders you placed before signing up.{" "}
          <Link href={`/auth/verify-email?email=${encodeURIComponent(data.user.email)}`} className="underline underline-offset-4">Verify now</Link>
        </p>
      )}

      <section>
        <h2 className="display mb-4 text-3xl">Orders</h2>
        {orders.length ? (
          <ul className="flex flex-col divide-y divide-rule border-y border-rule">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-3 hover:underline">
                  <span className="font-bold">#{o.number}</span>
                  <span>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(o.created_at))}</span>
                  <span>{ORDER_STATUS_LABELS[o.status] ?? o.status}</span>
                  <span className="tabular-nums">{formatPaise(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="prose-body">No orders yet. <Link href="/shop" className="underline underline-offset-4">Find something you love</Link>.</p>
        )}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="display text-3xl">Saved addresses</h2>
        {addresses.length > 0 && (
          <ul className="flex flex-col gap-3">
            {addresses.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
                <span>{a.name}, {a.line1}, {a.city} {a.postal_code}{a.is_default ? " (default)" : ""}</span>
                <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button type="submit" className="min-h-11 text-sm underline underline-offset-4">Remove</button></form>
              </li>
            ))}
          </ul>
        )}
        {customer ? <AddressForm /> : <p>Verify your email to save addresses.</p>}
      </section>
      <Link href="/wishlist" className="underline underline-offset-4">Your saved pieces</Link>
    </div>
  );
}
