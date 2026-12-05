import { CouponForm } from "@/components/admin/CouponForm";
import { adminQuery } from "@/lib/admin/access";
import { setCouponActive } from "@/lib/admin/coupon-actions";
import { formatPaise } from "@/lib/money";

export const metadata = { title: "Coupons" };

const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(d));

export default async function AdminCoupons() {
  const [coupons, products] = await adminQuery((sql, { store }) => Promise.all([
    sql<{ id: string; code: string; kind: string; value: number; min_order: number; usage_limit: number | null; used_count: number; starts_at: Date | null; expires_at: Date | null; active: boolean; products: number }>(
      `select c.id, c.code, c.kind, c.value::int, c.min_order::int, c.usage_limit, c.used_count, c.starts_at, c.expires_at, c.active,
              (select count(*) from coupon_products cp where cp.coupon_id = c.id)::int as products
       from coupons c where c.store_id = $1 order by c.created_at desc`, [store.id]),
    sql<{ id: string; title: string }>("select id, title from products where store_id = $1 and status = 'published' order by title", [store.id]),
  ]));
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Coupons</h1>
      <CouponForm products={products} />
      {coupons.length > 0 && (
        <div className="overflow-x-auto rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-ink-soft"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Rules</th><th className="p-3 text-right">Used</th><th className="p-3" /></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-t border-rule">
                  <td className="p-3 font-bold">{c.code}{!c.active && <span className="ml-2 font-normal text-ink-soft">(off)</span>}</td>
                  <td className="p-3">{c.kind === "percent" ? `${c.value}% off` : `${formatPaise(c.value)} off`}</td>
                  <td className="p-3 text-sm">{[c.min_order ? `min ${formatPaise(c.min_order)}` : "", c.products ? `${c.products} products` : "", c.starts_at ? `from ${day(c.starts_at)}` : "", c.expires_at ? `until ${day(c.expires_at)}` : ""].filter(Boolean).join(", ") || "Any order"}</td>
                  <td className="p-3 text-right tabular-nums">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td>
                  <td className="p-3 text-right">
                    <form action={setCouponActive}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.active)} /><button className="min-h-9 underline underline-offset-4">{c.active ? "Turn off" : "Turn on"}</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
