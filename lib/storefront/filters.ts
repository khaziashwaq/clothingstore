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
