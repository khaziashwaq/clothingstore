import Image from "next/image";
import Link from "next/link";
import { imageUrl, type EditorialCollection } from "@/lib/storefront/catalog";

/** Tile sizes repeat in this order; widths, proportions and drops differ so the spread reads like a magazine layout. */
const TILES = [
  { cell: "col-span-2 md:col-span-7", aspect: "aspect-[16/10]" },
  { cell: "md:col-span-4 md:col-start-9 md:mt-16", aspect: "aspect-square" },
  { cell: "md:col-span-3", aspect: "aspect-[4/5]" },
  { cell: "md:col-span-3 md:mt-12", aspect: "aspect-[4/5]" },
  { cell: "md:col-span-3", aspect: "aspect-[4/5]" },
  { cell: "md:col-span-3 md:mt-8", aspect: "aspect-[4/5]" },
  { cell: "col-span-2 md:col-span-6 md:col-start-4", aspect: "aspect-[16/10]" },
] as const;
const CHIPS = ["bg-[var(--rust)]", "bg-[var(--olive)]", "bg-[var(--denim)]"] as const;

/**
 * Shop by category: the store's real collections (or, without any, its
 * categories), each shown with its own newest photograph, a numbered chip and
 * the honest piece count. Nothing appears without pieces in it.
 */
export function CategoryTiles({ collections }: { collections: EditorialCollection[] }) {
  const shown = collections.filter((c) => c.count > 0 && c.images.length);
  if (!shown.length) return null;
  return (
    <section aria-labelledby="categories-heading" className="mx-auto max-w-[1440px] px-4 pt-24 md:px-8 md:pt-32">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
        <h2 id="categories-heading" className="display text-[clamp(2.6rem,6vw,5.5rem)]">Find your uniform</h2>
        <Link href="/categories" className="nav-link ua-mono inline-flex min-h-11 items-center">All collections</Link>
      </div>
      <ul className="grid grid-cols-2 items-start gap-x-3 gap-y-8 md:grid-cols-12 md:gap-x-6 md:gap-y-12">
        {shown.map((c, i) => {
          const tile = TILES[i % TILES.length];
          return (
            <li key={c.href} className={tile.cell}>
              <Link href={c.href} className="group block">
                <span className={`relative block overflow-hidden bg-paper-raised ${tile.aspect}`}>
                  <Image src={imageUrl(c.images[0])} alt="" fill sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
                  <span className={`ua-sticker absolute top-3 left-3 z-10 text-paper ${CHIPS[i % CHIPS.length]}`}>No. {String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className="mt-3 flex items-baseline justify-between gap-3 border-t border-ink pt-2">
                  <span className="display text-[clamp(1.7rem,3.2vw,3rem)] transition-colors group-hover:text-[var(--rust)]">{c.name}</span>
                  <span className="ua-mono shrink-0 text-ink-soft">{c.count} {c.count === 1 ? "piece" : "pieces"}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
