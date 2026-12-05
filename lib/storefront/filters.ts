import { fold } from "./fold.ts";
/** Catalogue filters, read from the URL. Pure, so it is unit tested; anything invalid is dropped. */
export const CONDITIONS = ["new_with_tags", "like_new", "excellent", "good", "fair"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const CONDITION_LABELS: Record<Condition, string> = {
  new_with_tags: "New with tags",
  like_new: "Like new",
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
};

export const SORTS = ["newest", "price_asc", "price_desc", "popular"] as const;
export type Sort = (typeof SORTS)[number];

export const PAGE_SIZE = 24;

export type Filters = {
  q: string;
  category: string | null;
  brands: string[];
  sizes: string[];
  conditions: Condition[];
  /** Rupees, as typed by the shopper. */
  minPrice: number | null;
  maxPrice: number | null;
  includeSold: boolean;
  sort: Sort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

const list = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value : value ? [value] : []).map((v) => v.trim()).filter((v) => v && v.length <= 60).slice(0, 20);
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
const rupees = (value: string | string[] | undefined) => {
  const n = Number(one(value));
  return one(value) !== "" && Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? Math.floor(n) : null;
};

export function parseFilters(params: Params): Filters {
  const category = one(params.category);
  const sort = one(params.sort) as Sort;
  const page = Number.parseInt(one(params.page), 10);
  return {
    q: one(params.q).slice(0, 100),
    category: /^[a-z0-9-]{1,60}$/.test(category) ? category : null,
    brands: list(params.brand),
    sizes: list(params.size),
    conditions: list(params.condition).filter((c): c is Condition => (CONDITIONS as readonly string[]).includes(c)),
    minPrice: rupees(params.min),
    maxPrice: rupees(params.max),
    includeSold: one(params.sold) === "1",
    sort: (SORTS as readonly string[]).includes(sort) ? sort : "newest",
    page: Number.isInteger(page) && page >= 1 && page <= 500 ? page : 1,
  };
}

/** Builds the URL for a filter change, dropping defaults so links stay short. */
export function filtersToSearch(filters: Partial<Filters>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  for (const brand of filters.brands ?? []) params.append("brand", brand);
  for (const size of filters.sizes ?? []) params.append("size", size);
  for (const condition of filters.conditions ?? []) params.append("condition", condition);
  if (filters.minPrice != null) params.set("min", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("max", String(filters.maxPrice));
  if (filters.includeSold) params.set("sold", "1");
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const search = params.toString();
  return search ? `?${search}` : "";
}

/**
 * One removable chip per active filter: its label and the shop URL with only that
 * filter taken off (back to page 1). Sort is not a filter and stays.
 */
export function activeFilterChips(filters: Filters, categoryName?: string): { label: string; href: string }[] {
  const without = (change: Partial<Filters>) => `/shop${filtersToSearch({ ...filters, ...change, page: 1 })}`;
  const chips: { label: string; href: string }[] = [];
  if (filters.q) chips.push({ label: `“${filters.q}”`, href: without({ q: "" }) });
  if (filters.category) chips.push({ label: categoryName ?? filters.category, href: without({ category: null }) });
  for (const b of filters.brands) chips.push({ label: b, href: without({ brands: filters.brands.filter((x) => x !== b) }) });
  for (const s of filters.sizes) chips.push({ label: /^(\d+|[A-Z]{1,4})$/i.test(s) ? `Size ${s}` : s, href: without({ sizes: filters.sizes.filter((x) => x !== s) }) });
  for (const c of filters.conditions) chips.push({ label: CONDITION_LABELS[c], href: without({ conditions: filters.conditions.filter((x) => x !== c) }) });
  if (filters.minPrice != null) chips.push({ label: `From ₹${filters.minPrice}`, href: without({ minPrice: null }) });
  if (filters.maxPrice != null) chips.push({ label: `Up to ₹${filters.maxPrice}`, href: without({ maxPrice: null }) });
  if (filters.includeSold) chips.push({ label: "Including sold", href: without({ includeSold: false }) });
  return chips;
}

/** "Puffers" → "puffer", "dresses" → "dress", "jeans" → "jean"; "dress" and short words stay. */
const singular = (word: string) =>
  word.length > 4 && /(s|x|z|ch|sh)es$/.test(word) ? word.slice(0, -2)
  : word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1)
  : word;

/**
 * A shopper's search as a Postgres tsquery: every word must match the start of a
 * word in the listing ("puff" finds "puffer"), plurals fall back to the singular,
 * Latin accents fold away ("stüssy" → "stussy", matching the folded index), and
 * only letters, marks and digits survive, so no tsquery syntax can get in.
 */
export function searchTerms(q: string): string | null {
  const words = fold(q).replace(/['’]/g, "").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).slice(0, 8);
  return words.length ? words.map((w) => `${singular(w)}:*`).join(" & ") : null;
}
