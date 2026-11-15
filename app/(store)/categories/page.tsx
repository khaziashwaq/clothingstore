import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/store/Reveal";
import { getStorefront, imageUrl } from "@/lib/storefront/catalog";
import { storeQuery } from "@/lib/server/request";

export const metadata: Metadata = { title: "Categories" };

/** Every category as a line in an index, with its newest photograph alongside. */
export default async function CategoriesPage() {
  if (!(await getStorefront())) notFound();
  const categories = await storeQuery((sql, { storeId }) =>
    sql<{ name: string; slug: string; count: number; image: string | null }>(
      `select c.name, c.slug,
              (select count(*) from products p where p.category_id = c.id and p.status = 'published')::int as count,
              (select i.path from products p join product_images i on i.product_id = p.id
               where p.category_id = c.id and p.status = 'published' order by p.published_at desc, i.position limit 1) as image
       from categories c where c.store_id = $1 order by c.position, c.name`,
      [storeId],
    ),
  );
  const shown = categories.filter((c) => c.count > 0);
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      <h1 className="display mb-12 text-[clamp(3rem,8vw,7.5rem)] leading-[0.9]">Categories</h1>
      <ul className="border-t border-ink">
        {shown.map((c, i) => (
          <Reveal as="li" key={c.slug} delay={i * 40} className="border-b border-rule">
            <Link href={`/shop?category=${c.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-6 py-5 md:grid-cols-[1fr_8rem_auto]">
              <span className="display text-[clamp(2.2rem,5vw,4.5rem)] leading-none transition-transform duration-300 group-hover:translate-x-3 motion-reduce:transition-none">{c.name}</span>
              <span className="label text-ink-soft">{c.count} {c.count === 1 ? "piece" : "pieces"}</span>
              <span className="relative hidden aspect-[3/4] w-20 overflow-hidden bg-paper-raised md:block">
                {c.image && <Image src={imageUrl(c.image)} alt="" fill sizes="80px" className="object-cover" />}
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
      {!shown.length && <p className="text-lg text-ink-soft">Categories appear here once pieces are listed.</p>}
    </div>
  );
}
