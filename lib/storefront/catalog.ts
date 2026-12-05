import { cache } from "react";
import { memo } from "@/lib/server/memo";
import { currentStore, forgetStores, storeQuery, type Store } from "@/lib/server/request";
import { PAGE_SIZE, searchTerms, type Condition, type Filters, type Sort } from "./filters";
import { parseSettings, type StoreSettings } from "./settings";
import { groupIssues, type ArchiveIssue } from "./issues";
export type { ArchiveIssue } from "./issues";

export type ProductCard = {
  id: string;
  slug: string;
  title: string;
  brand: string | null;
  price: number;
  originalPrice: number | null;
  condition: Condition;
  image: string | null;
  /** The second photo, shown on hover. */
  hoverImage?: string | null;
  sizes: string[];
  available: boolean;
  publishedAt?: Date | string | null;
  /** Units for sale across all sizes. */
  units?: number;
  categoryName?: string | null;
};

export type ProductDetail = ProductCard & {
  /** Units across all sizes, for honest scarcity wording. */
  totalUnits: number;
  description: string;
  defects: string;
  colour: string | null;
  measurements: Record<string, number | string>;
  category: { name: string; slug: string } | null;
  images: { path: string; alt: string }[];
  variants: { id: string; size: string; price: number; available: number }[];
};

export type Storefront = { store: Store; settings: StoreSettings };

export { imageUrl } from "./catalog-shared";

const CARD_COLUMNS = `
  p.id, p.slug, p.title, p.brand, p.price::int as price, p.original_price::int as "originalPrice",
  p.condition,
  (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as image,
  (select i.path from product_images i where i.product_id = p.id order by i.position offset 1 limit 1) as "hoverImage",
  (select coalesce(array_agg(v.size order by v.position, v.size), '{}') from product_variants v where v.product_id = p.id) as sizes,
  exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0) as available,
  p.published_at as "publishedAt",
  (select coalesce(sum(v.stock_available), 0) from product_variants v where v.product_id = p.id)::int as units,
  (select c.name from categories c where c.id = p.category_id) as "categoryName"`;

const ORDER_BY: Record<Sort, string> = {
  newest: "p.published_at desc nulls last, p.created_at desc",
  price_asc: "p.price asc, p.published_at desc",
  price_desc: "p.price desc, p.published_at desc",
  popular: "p.popularity desc, p.published_at desc",
};

/** The current store and its settings, or null on the platform domain. */
// Settings are read by every page; an owner's save clears this (see forgetStorefronts).
const settingsByStore = memo<StoreSettings | null>(30_000);

export const getStorefront = cache(async (): Promise<Storefront | null> => {
  const store = await currentStore();
  if (!store) return null;
  const settings = await settingsByStore.get(store.id, async () => {
    const rows = await storeQuery((sql) =>
      sql<Parameters<typeof parseSettings>[0]>(
        "select theme, branding, contact, policies, shipping, homepage, cod_enabled from store_settings where store_id = $1",
        [store.id],
      ),
    );
    return rows[0] ? parseSettings(rows[0]) : null;
  }, (value) => value !== null);
  return settings ? { store, settings } : null;
});

/** Forgets cached stores and settings so the next page reads them fresh. */
export function forgetStorefronts() {
  settingsByStore.clear();
  forgetStores();
}

export async function listProducts(filters: Filters) {
  return storeQuery(async (sql, { storeId }) => {
    const where = ["p.store_id = $1", "p.status = 'published'"];
    const values: unknown[] = [storeId];
    const add = (clause: (n: string) => string, value: unknown) => {
      values.push(value);
      where.push(clause(`$${values.length}`));
    };

    // Title, brand and description (indexed), plus the category name and colour.
    const terms = searchTerms(filters.q);
    if (terms) add((n) => `(p.search || to_tsvector('simple', app.fold(coalesce((select c.name from categories c where c.id = p.category_id), '') || ' ' || coalesce(p.colour, '')))) @@ to_tsquery('simple', ${n})`, terms);
    if (filters.category) {
      add((n) => `p.category_id = (select c.id from categories c where c.store_id = $1 and c.slug = ${n})`, filters.category);
    }
    if (filters.brands.length) add((n) => `p.brand = any(${n}::text[])`, filters.brands);
    if (filters.conditions.length) add((n) => `p.condition = any(${n}::text[])`, filters.conditions);
    if (filters.minPrice != null) add((n) => `p.price >= ${n}`, filters.minPrice * 100);
    if (filters.maxPrice != null) add((n) => `p.price <= ${n}`, filters.maxPrice * 100);
    if (filters.sizes.length) {
      add((n) => `exists (select 1 from product_variants v where v.product_id = p.id and v.size = any(${n}::text[]))`, filters.sizes);
    }
    if (!filters.includeSold) {
      where.push("exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0)");
    }

    values.push(PAGE_SIZE, (filters.page - 1) * PAGE_SIZE);
    const rows = await sql<ProductCard & { total: number }>(
      `select ${CARD_COLUMNS}, count(*) over ()::int as total
       from products p
       where ${where.join(" and ")}
       order by ${ORDER_BY[filters.sort]}
       limit $${values.length - 1} offset $${values.length}`,
      values,
    );
    return { items: rows.map(({ total: _total, ...card }) => card), total: rows[0]?.total ?? 0 };
  });
}

/** Filter options that actually exist in this store's published catalogue. */
export async function catalogueFacets() {
  return storeQuery(async (sql, { storeId }) => {
    const [categories, brands, sizes] = await Promise.all([
      sql<{ name: string; slug: string }>(
        `select c.name, c.slug from categories c
         where c.store_id = $1 and exists (select 1 from products p where p.category_id = c.id and p.status = 'published')
         order by c.position, c.name`,
        [storeId],
      ),
      sql<{ brand: string }>(
        `select distinct p.brand from products p where p.store_id = $1 and p.status = 'published' and p.brand is not null order by 1`,
        [storeId],
      ),
      sql<{ size: string }>(
        `select distinct v.size from product_variants v join products p on p.id = v.product_id
         where p.store_id = $1 and p.status = 'published' order by 1`,
        [storeId],
      ),
    ]);
    return { categories, brands: brands.map((r) => r.brand), sizes: sizes.map((r) => r.size) };
  });
}

export async function newArrivals(limit = 8) {
  return listProducts({ q: "", category: null, brands: [], sizes: [], conditions: [], minPrice: null, maxPrice: null, includeSold: false, sort: "newest", page: 1 })
    .then((result) => result.items.slice(0, limit));
}

export async function trending(limit = 8) {
  return listProducts({ q: "", category: null, brands: [], sizes: [], conditions: [], minPrice: null, maxPrice: null, includeSold: false, sort: "popular", page: 1 })
    .then((result) => result.items.slice(0, limit));
}

export const getProduct = cache(async (slug: string): Promise<ProductDetail | null> => {
  // One query (photos and sizes as json arrays): each round trip to the database counts.
  const rows = await storeQuery((sql, { storeId }) =>
    sql<Omit<ProductDetail, "totalUnits">>(
      `select ${CARD_COLUMNS}, p.description, p.defects, p.colour, p.measurements,
              (select json_build_object('name', c.name, 'slug', c.slug) from categories c where c.id = p.category_id) as category,
              coalesce((select json_agg(json_build_object('path', i.path, 'alt', i.alt) order by i.position)
                        from product_images i where i.product_id = p.id), '[]') as images,
              coalesce((select json_agg(json_build_object('id', v.id, 'size', v.size, 'price', coalesce(v.price_override, p.price)::int, 'available', v.stock_available)
                                 order by v.position, v.size)
                        from product_variants v where v.product_id = p.id), '[]') as variants
       from products p where p.store_id = $1 and p.slug = $2 and p.status = 'published'`,
      [storeId, slug],
    ),
  );
  const product = rows[0];
  if (!product) return null;
  return { ...product, totalUnits: product.variants.reduce((sum, v) => sum + v.available, 0) };
});

/** Pieces like the one at `slug`: same category first, then same brand, newest first. Looked up by slug so it can run alongside getProduct. */
export async function relatedProducts(slug: string, limit = 4) {
  return storeQuery(async (sql, { storeId }) =>
    sql<ProductCard>(
      `with this as (select id, category_id, brand from products where store_id = $1 and slug = $2)
       select ${CARD_COLUMNS} from products p, this
       where p.store_id = $1 and p.status = 'published' and p.id <> this.id
         and exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0)
       order by (p.category_id is not distinct from this.category_id) desc,
                (p.brand is not distinct from this.brand) desc, p.published_at desc
       limit $3`,
      [storeId, slug, limit],
    ),
  );
}

export async function listCollections({ featuredOnly = false } = {}) {
  return storeQuery(async (sql, { storeId }) =>
    sql<{ id: string; name: string; slug: string; description: string; imagePath: string | null }>(
      `select c.id, c.name, c.slug, c.description, coalesce(c.image_path,
         (select i.path from product_collections pc join product_images i on i.product_id = pc.product_id
          where pc.collection_id = c.id order by pc.position, i.position limit 1)) as "imagePath"
       from collections c where c.store_id = $1 ${featuredOnly ? "and c.featured" : ""}
       order by c.position, c.name`,
      [storeId],
    ),
  );
}

/** Cached per request: the segment layout checks it exists, the page renders it. */
export const getCollection = cache(async (slug: string) => {
  return storeQuery(async (sql, { storeId }) => {
    const rows = await sql<{ id: string; name: string; description: string }>(
      "select id, name, description from collections where store_id = $1 and slug = $2",
      [storeId, slug],
    );
    if (!rows[0]) return null;
    const items = await sql<ProductCard>(
      `select ${CARD_COLUMNS} from products p join product_collections pc on pc.product_id = p.id
       where pc.collection_id = $1 and p.status = 'published' order by pc.position, p.published_at desc`,
      [rows[0].id],
    );
    return { ...rows[0], items };
  });
});

export type EditorialCollection = { name: string; href: string; description: string; images: string[]; count: number };

/**
 * Collections for the homepage, with up to three photos each. Uses the store's
 * featured collections, then any collections, then its categories, so a new
 * store still gets an editorial homepage from real products.
 */
export async function editorialCollections(limit = 5): Promise<EditorialCollection[]> {
  return storeQuery(async (sql, { storeId }) => {
    const collections = await sql<EditorialCollection>(
      `select c.name, '/collections/' || c.slug as href, c.description,
              coalesce((select array_agg(path) from (
                select (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as path
                from product_collections pc join products p on p.id = pc.product_id
                where pc.collection_id = c.id and p.status = 'published' order by pc.position limit 3) x where path is not null), '{}') as images,
              (select count(*) from product_collections pc join products p on p.id = pc.product_id where pc.collection_id = c.id and p.status = 'published')::int as count
       from collections c where c.store_id = $1 order by c.featured desc, c.position, c.name limit $2`,
      [storeId, limit],
    );
    const withProducts = collections.filter((c) => c.count > 0);
    if (withProducts.length) return withProducts;
    return sql<EditorialCollection>(
      `select c.name, '/shop?category=' || c.slug as href, '' as description,
              coalesce((select array_agg(path) from (
                select (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as path
                from products p where p.category_id = c.id and p.status = 'published' order by p.published_at desc limit 3) x where path is not null), '{}') as images,
              (select count(*) from products p where p.category_id = c.id and p.status = 'published')::int as count
       from categories c where c.store_id = $1
         and exists (select 1 from products p where p.category_id = c.id and p.status = 'published')
       order by c.position, c.name limit $2`,
      [storeId, limit],
    );
  });
}

/** How many pieces are on sale right now. Used for honest editorial labels. */
export async function availableCount(): Promise<number> {
  return storeQuery(async (sql, { storeId }) =>
    (await sql<{ n: number }>(
      "select count(*)::int as n from products p where p.store_id = $1 and p.status = 'published' and exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0)",
      [storeId],
    ))[0].n,
  );
}

/** Pieces shoppers have saved most, still on sale. Empty until people start saving. */
export async function mostSaved(limit = 10) {
  return storeQuery((sql, { storeId }) =>
    sql<ProductCard>(
      `select ${CARD_COLUMNS} from products p
       where p.store_id = $1 and p.status = 'published' and p.popularity > 0
         and exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0)
       order by p.popularity desc, p.published_at desc limit $2`,
      [storeId, limit],
    ),
  );
}

/** The newest piece that is genuinely one of one (a single size, a single unit), with full details. */
export async function spotlightPiece(candidates: ProductCard[]): Promise<ProductDetail | null> {
  for (const candidate of candidates.filter((c) => c.available).slice(0, 6)) {
    const detail = await getProduct(candidate.slug);
    if (detail && detail.variants.length === 1 && detail.totalUnits === 1) return detail;
  }
  return null;
}

export type DiaryEntry = Pick<ProductCard, "id" | "slug" | "title" | "brand" | "condition" | "image" | "publishedAt"> & { description: string; defects: string };

/** The latest listings with the seller's own notes, newest first: the store's log of what it found. */
export async function diaryEntries(limit = 4): Promise<DiaryEntry[]> {
  return storeQuery((sql, { storeId }) =>
    sql<DiaryEntry>(
      `select p.id, p.slug, p.title, p.brand, p.condition, p.published_at as "publishedAt", p.description, p.defects,
              (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as image
       from products p where p.store_id = $1 and p.status = 'published' and p.published_at is not null
       order by p.published_at desc limit $2`,
      [storeId, limit],
    ),
  );
}


/**
 * The store's listings grouped into weekly issues, newest first. Issue numbers
 * count the weeks that had listings, from the store's first, so they only ever
 * describe real drops. Sold pieces stay in their issue: that is the archive.
 */
export async function archiveIssues(limit = 400): Promise<ArchiveIssue[]> {
  const rows = await storeQuery((sql, { storeId }) =>
    sql<ProductCard & { week: string }>(
      `select ${CARD_COLUMNS}, to_char(date_trunc('week', p.published_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as week
       from products p where p.store_id = $1 and p.status = 'published' and p.published_at is not null
       order by p.published_at desc limit $2`,
      [storeId, limit],
    ),
  );
  return groupIssues(rows);
}

const latestIssueByStore = memo<{ number: number; week: string; count: number } | null>(60_000);

/** The newest weekly issue's number, week and size, for the announcement bar. Cached for a minute. */
export async function latestIssue() {
  const store = await currentStore();
  if (!store) return null;
  return latestIssueByStore.get(store.id, () =>
    storeQuery(async (sql, { storeId }) => {
      const [row] = await sql<{ number: number; week: string | null; count: number }>(
        `with weeks as (
           select date_trunc('week', published_at at time zone 'Asia/Kolkata') as wk, count(*)::int as n
           from products where store_id = $1 and status = 'published' and published_at is not null group by 1)
         select (select count(*)::int from weeks) as number, to_char(max(wk), 'YYYY-MM-DD') as week,
                coalesce((select n from weeks order by wk desc limit 1), 0) as count from weeks`,
        [storeId],
      );
      return row?.week ? { number: row.number, week: row.week, count: row.count } : null;
    }),
  );
}
