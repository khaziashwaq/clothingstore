import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilterSheet } from "@/components/store/FilterSheet";
import { ProductGrid } from "@/components/store/ProductCard";
import { catalogueFacets, getStorefront, listProducts } from "@/lib/storefront/catalog";
import { savedProductIds } from "@/lib/storefront/wishlist-data";
import { activeFilterChips, CONDITION_LABELS, CONDITIONS, filtersToSearch, PAGE_SIZE, parseFilters, type Filters } from "@/lib/storefront/filters";

export const metadata: Metadata = { title: "Shop" };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const SORT_LABELS = { newest: "Newest", price_asc: "Price, low to high", price_desc: "Price, high to low", popular: "Most popular" } as const;

function Checks({ name, legend, options, selected }: { name: string; legend: string; options: { value: string; label: string }[]; selected: string[] }) {
  if (!options.length) return null;
  return (
    <fieldset className="flex flex-col gap-1 border-t border-rule pt-4">
      <legend className="pb-2 font-bold">{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex min-h-9 items-center gap-2">
          <input type="checkbox" name={name} value={option.value} defaultChecked={selected.includes(option.value)} className="size-4 accent-[var(--ink)]" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export default async function ShopPage({ searchParams }: PageProps) {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const params = await searchParams;
  const filters = parseFilters(params);
  const [{ items, total }, facets, saved] = await Promise.all([listProducts(filters), catalogueFacets(), savedProductIds()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const category = facets.categories.find((c) => c.slug === filters.category);
  const pageLink = (page: number) => `/shop${filtersToSearch({ ...filters, page } satisfies Partial<Filters>)}`;
  const chips = activeFilterChips(filters, category?.name);
  const archive = storefront.settings.theme === "underground_archive";
  const active = filters.q || filters.category || filters.brands.length || filters.sizes.length || filters.conditions.length || filters.minPrice != null || filters.maxPrice != null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      {archive && <p className="ua-mono text-ink-soft">{category ? "Collection" : filters.q ? "Search" : "Everything in stock"}</p>}
      <h1 className={`display text-[clamp(3rem,7vw,6.5rem)] leading-[0.9] ${archive ? "mt-1" : ""}`}>{category?.name ?? (filters.q ? `“${filters.q}”` : "Shop")}</h1>
      <p className="label mt-3 text-ink-soft" role="status">
        {total} {total === 1 ? "piece" : "pieces"}
      </p>
      {chips.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <h2 className="sr-only">Active filters</h2>
          <ul className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip.label + chip.href}>
                <Link href={chip.href} className="inline-flex min-h-10 items-center gap-2 border border-ink bg-paper-raised px-3 text-sm hover:bg-ink hover:text-paper">
                  {chip.label}
                  <span aria-hidden>✕</span>
                  <span className="sr-only">(remove filter)</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={filters.sort !== "newest" ? `/shop?sort=${filters.sort}` : "/shop"} className="inline-flex min-h-10 items-center px-2 text-sm underline underline-offset-4">Clear all</Link>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <FilterSheet active={[filters.category, ...filters.brands, ...filters.sizes, ...filters.conditions, filters.minPrice, filters.maxPrice].filter((x) => x !== null && x !== "").length}>
        <form action="/shop" className="flex flex-col gap-5" aria-label="Filter products">
          <label className="flex flex-col gap-1">
            <span className="font-bold">Search</span>
            <input type="search" name="q" defaultValue={filters.q} autoFocus={params.focus === "search"} placeholder="Brand, item, colour" className="min-h-11 rounded-[var(--control-radius)] border border-rule bg-paper px-3" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-bold">Category</span>
            <select name="category" defaultValue={filters.category ?? ""} className="min-h-11 rounded-[var(--control-radius)] border border-rule bg-paper px-2">
              <option value="">All categories</option>
              {facets.categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </label>
          <Checks name="size" legend="Size" options={facets.sizes.map((s) => ({ value: s, label: s }))} selected={filters.sizes} />
          <Checks name="brand" legend="Brand" options={facets.brands.map((b) => ({ value: b, label: b }))} selected={filters.brands} />
          <Checks name="condition" legend="Condition" options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] }))} selected={filters.conditions} />
          <fieldset className="flex flex-col gap-2 border-t border-rule pt-4">
            <legend className="pb-2 font-bold">Price (₹)</legend>
            <div className="flex gap-2">
              <input type="number" name="min" min={0} inputMode="numeric" defaultValue={filters.minPrice ?? ""} placeholder="Min" aria-label="Minimum price in rupees" className="min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3" />
              <input type="number" name="max" min={0} inputMode="numeric" defaultValue={filters.maxPrice ?? ""} placeholder="Max" aria-label="Maximum price in rupees" className="min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3" />
            </div>
          </fieldset>
          <label className="flex min-h-9 items-center gap-2 border-t border-rule pt-4">
            <input type="checkbox" name="sold" value="1" defaultChecked={filters.includeSold} className="size-4 accent-[var(--ink)]" />
            Show sold pieces
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-bold">Sort by</span>
            <select name="sort" defaultValue={filters.sort} className="min-h-11 rounded-[var(--control-radius)] border border-rule bg-paper px-2">
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="min-h-11 rounded-[var(--control-radius)] bg-ink font-bold text-paper">
            Apply filters
          </button>
          {active ? (
            <Link href="/shop" className="text-center underline underline-offset-4">Clear all</Link>
          ) : null}
        </form>
        </FilterSheet>

        <div>
          {items.length ? (
            <ProductGrid products={items} storeId={storefront.store.id} savedIds={saved} back={`/shop${filtersToSearch(filters)}`} priorityCount={4} editorial={!filters.q && filters.page === 1} />
          ) : (
            <div className="flex flex-col items-start gap-4 py-10">
              <p className="prose-body text-lg">Nothing matches those filters.</p>
              <Link href="/shop" className="underline underline-offset-4">See everything in the shop</Link>
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-14 flex items-center justify-between gap-4">
              {filters.page > 1 ? <Link href={pageLink(filters.page - 1)} className="inline-flex min-h-11 items-center underline">Previous page</Link> : <span />}
              <span className="text-ink-soft">Page {filters.page} of {pages}</span>
              {filters.page < pages ? <Link href={pageLink(filters.page + 1)} className="inline-flex min-h-11 items-center underline">Next page</Link> : <span />}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
