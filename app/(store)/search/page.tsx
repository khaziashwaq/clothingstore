import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { catalogueFacets, getStorefront, listProducts } from "@/lib/storefront/catalog";
import { parseFilters, searchTerms } from "@/lib/storefront/filters";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

export const metadata: Metadata = { title: "Search" };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Search: one big field, results under it. Matches the start of words in a
 * piece's title, brand, description, category and colour ("puff" finds puffers).
 * Narrowing by size, price and so on continues on the shop page.
 */
export default async function SearchPage({ searchParams }: PageProps) {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const filters = parseFilters(await searchParams);
  const q = filters.q;
  const searchable = searchTerms(q) !== null;
  const [result, facets, saved] = await Promise.all([
    searchable ? listProducts({ ...filters, page: 1 }) : null,
    searchable ? null : catalogueFacets(),
    savedProductIds(),
  ]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      <h1 className="display text-[clamp(3rem,7vw,6.5rem)] leading-[0.9]">Search</h1>
      <form action="/search" role="search" className="mt-6 flex max-w-3xl gap-2">
        <label htmlFor="search-q" className="sr-only">Search the shop</label>
        <input id="search-q" type="search" name="q" defaultValue={q} autoFocus={!q} enterKeyHint="search"
          placeholder="Try a brand, “puffer”, “denim”…" autoComplete="off"
          className="min-h-14 min-w-0 flex-1 rounded-[var(--control-radius)] border-2 border-ink bg-paper-raised px-4 text-lg" />
        <button type="submit" className="min-h-14 shrink-0 cursor-pointer rounded-[var(--control-radius)] bg-ink px-6 font-bold text-paper">Search</button>
      </form>

      {result ? (
        <section aria-labelledby="results-heading" className="mt-10">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-rule pb-3">
            <h2 id="results-heading" className="label text-ink-soft" role="status">
              {result.total} {result.total === 1 ? "piece" : "pieces"} for “{q}”
            </h2>
            {result.total > 0 && <Link href={`/shop?q=${encodeURIComponent(q)}`} className="nav-link label inline-flex min-h-11 items-center">Filter these results</Link>}
          </div>
          {result.items.length ? (
            <ProductGrid products={result.items} storeId={storefront.store.id} savedIds={saved} back={`/search?q=${encodeURIComponent(q)}`} priorityCount={4} editorial={false} />
          ) : (
            <div className="flex flex-col items-start gap-3 py-6">
              <p className="text-lg">Nothing matches “{q}” right now. Try fewer words or a brand name.</p>
              <Link href="/shop" className="underline underline-offset-4">Browse everything instead</Link>
            </div>
          )}
          {result.total > result.items.length && (
            <Link href={`/shop?q=${encodeURIComponent(q)}&page=2`} className="mt-10 inline-flex min-h-11 items-center underline underline-offset-4">See more results</Link>
          )}
        </section>
      ) : facets && (facets.categories.length > 0 || facets.brands.length > 0) && (
        <section aria-label="Suggestions" className="mt-10 flex flex-col gap-6">
          {facets.categories.length > 0 && (
            <div>
              <h2 className="label text-ink-soft">Categories</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {facets.categories.map((c) => <li key={c.slug}><Link href={`/shop?category=${c.slug}`} className="inline-flex min-h-11 items-center border border-ink px-4 hover:bg-ink hover:text-paper">{c.name}</Link></li>)}
              </ul>
            </div>
          )}
          {facets.brands.length > 0 && (
            <div>
              <h2 className="label text-ink-soft">Brands</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {facets.brands.slice(0, 16).map((b) => <li key={b}><Link href={`/search?q=${encodeURIComponent(b)}`} className="inline-flex min-h-11 items-center border border-rule px-4 hover:border-ink">{b}</Link></li>)}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
