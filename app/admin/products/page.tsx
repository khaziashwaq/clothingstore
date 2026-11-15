import Image from "next/image";
import Link from "next/link";
import { adminQuery } from "@/lib/admin/access";
import { formatPaise } from "@/lib/money";
import { imageUrl } from "@/lib/storefront/catalog-shared";

type PageProps = { searchParams: Promise<{ q?: string; status?: string; stock?: string }> };
const STATUS = { draft: "Draft", published: "Published", archived: "Archived" } as const;

export default async function AdminProducts({ searchParams }: PageProps) {
  const { q = "", status = "", stock = "" } = await searchParams;
  const rows = await adminQuery((sql, { store }) =>
    sql<{ id: string; title: string; brand: string | null; price: number; status: keyof typeof STATUS; image: string | null; available: number; sold: number }>(
      `select p.id, p.title, p.brand, p.price::int, p.status,
              (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as image,
              coalesce(sum(v.stock_available), 0)::int as available, coalesce(sum(v.stock_sold), 0)::int as sold
       from products p left join product_variants v on v.product_id = p.id
       where p.store_id = $1
         and ($2 = '' or p.search @@ websearch_to_tsquery('simple', $2) or p.title ilike '%' || $2 || '%')
         and ($3 = '' or p.status = $3)
       group by p.id
       having ($4 <> 'low' or coalesce(sum(v.stock_available), 0) between 1 and 2)
          and ($4 <> 'out' or coalesce(sum(v.stock_available), 0) = 0)
       order by p.updated_at desc limit 200`,
      [store.id, q.slice(0, 100), status in STATUS ? status : "", stock],
    ),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <Link href="/admin/products/import" className="inline-flex min-h-10 items-center rounded-[var(--control-radius)] border border-ink px-4 font-bold">Import CSV</Link>
          <Link href="/admin/products/new" className="inline-flex min-h-10 items-center rounded-[var(--control-radius)] bg-accent px-4 font-bold text-accent-ink">Add a product</Link>
        </div>
      </div>
      <form className="flex flex-wrap gap-2" aria-label="Filter products">
        <input type="search" name="q" defaultValue={q} placeholder="Search title or brand" aria-label="Search products" className="min-h-10 flex-1 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3" />
        <select name="status" defaultValue={status} aria-label="Status" className="min-h-10 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-2">
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select name="stock" defaultValue={stock} aria-label="Stock" className="min-h-10 rounded-[var(--control-radius)] border border-rule bg-paper-raised px-2">
          <option value="">Any stock</option><option value="low">Running low</option><option value="out">Sold out</option>
        </select>
        <button type="submit" className="min-h-10 rounded-[var(--control-radius)] border border-ink px-4 font-bold">Filter</button>
      </form>
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-ink-soft"><tr><th className="p-3">Product</th><th className="p-3">Status</th><th className="p-3 text-right">Price</th><th className="p-3 text-right">In stock</th><th className="p-3 text-right">Sold</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-rule">
                  <td className="p-3">
                    <Link href={`/admin/products/${r.id}`} className="flex items-center gap-3">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded bg-paper">{r.image && <Image src={imageUrl(r.image)} alt="" fill sizes="48px" className="object-cover" />}</span>
                      <span><span className="block font-bold underline-offset-4 hover:underline">{r.title}</span>{r.brand && <span className="text-sm text-ink-soft">{r.brand}</span>}</span>
                    </Link>
                  </td>
                  <td className="p-3">{STATUS[r.status]}</td>
                  <td className="p-3 text-right tabular-nums">{formatPaise(r.price)}</td>
                  <td className={`p-3 text-right tabular-nums ${r.available === 0 ? "text-sold" : ""}`}>{r.available}</td>
                  <td className="p-3 text-right tabular-nums">{r.sold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-ink-soft">No products match. <Link href="/admin/products/new" className="underline">Add your first piece</Link>.</p>}
    </div>
  );
}
