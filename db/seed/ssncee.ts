/**
 * Seeds SSNCEE, the first store, from its existing catalogue (data/products.ts).
 * Re-running updates products in place. Development branches only.
 *
 *   npm run db:seed:ssncee
 *
 * The old data has no condition field, so every piece is seeded as "excellent"
 * for the owner to review; pieces without a price ("Price in DM") are drafts.
 */
import pg from "pg";
import { CATEGORIES, products } from "../../data/products.ts";

if (process.env.NEON_BRANCH === "production" && !process.argv.includes("--allow-production")) {
  throw new Error("Refusing to seed the production branch. Pass --allow-production to override.");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();

const slugify = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 100);

try {
  await client.query("begin");
  const store = await client.query<{ id: string }>(
    `insert into stores (slug, name, status) values ('ssncee', 'SSNCEE', 'active')
     on conflict (slug) do update set name = excluded.name
     returning id`,
  );
  const storeId = store.rows[0].id;

  await client.query(
    `insert into store_settings (store_id, theme, branding, contact, homepage, cod_enabled, shipping)
     values ($1, 'minimal_streetwear', $2, $3, $4, false, '{"flat_rate": 0, "free_over": null}')
     on conflict (store_id) do nothing`,
    [
      storeId,
      { tagline: "Archive, vintage and reworked clothing. Est. 2022.", logo_path: "/brand/logo.svg" },
      { instagram: "https://www.instagram.com/ssncee", threads: "https://www.threads.net/@ssncee" },
      { sections: ["hero", "new_arrivals", "categories", "collections", "trending", "newsletter"] },
    ],
  );

  const categoryIds = new Map<string, string>();
  for (const [position, name] of CATEGORIES.entries()) {
    const { rows } = await client.query<{ id: string }>(
      `insert into categories (store_id, name, slug, position) values ($1, $2, $3, $4)
       on conflict (store_id, slug) do update set name = excluded.name, position = excluded.position
       returning id`,
      [storeId, name, slugify(name), position],
    );
    categoryIds.set(name, rows[0].id);
  }

  let published = 0;
  for (const item of products) {
    const priced = item.price !== null;
    const status = priced ? "published" : "draft";
    if (priced) published++;
    const description = [item.fit ? `Fit: ${item.fit}.` : "", `Size: ${item.size}.`, item.notes].filter(Boolean).join(" ");
    const defects = item.notes.toLowerCase().includes("fading") ? item.notes : "";

    const { rows } = await client.query<{ id: string }>(
      `insert into products (store_id, slug, title, description, brand, category_id, condition, defects,
                             measurements, price, status, published_at)
       values ($1, $2, $3, $4, $5, $6, 'excellent', $7, $8, $9, $10, case when $10 = 'published' then now() end)
       on conflict (store_id, slug) do update set
         title = excluded.title, description = excluded.description, brand = excluded.brand,
         category_id = excluded.category_id, measurements = excluded.measurements, price = excluded.price,
         defects = excluded.defects, updated_at = now()
       returning id`,
      [storeId, item.id, item.name, description, item.brand, categoryIds.get(item.category), defects,
       item.measurements, (item.price ?? 0) * 100, status],
    );
    const productId = rows[0].id;

    await client.query("delete from product_images where product_id = $1", [productId]);
    for (const [position, path] of item.images.entries()) {
      await client.query(
        "insert into product_images (store_id, product_id, path, alt, position) values ($1, $2, $3, $4, $5)",
        [storeId, productId, path, `${item.brand} ${item.name}, photo ${position + 1}`, position],
      );
    }

    // One-of-one: one unit, already sold if the old site marked it sold.
    await client.query(
      `insert into product_variants (store_id, product_id, size, stock_available, stock_sold)
       values ($1, $2, $3, $4, $5)
       on conflict (product_id, size) do nothing`,
      [storeId, productId, item.size, item.sold ? 0 : 1, item.sold ? 1 : 0],
    );
  }

  await client.query("commit");
  console.log(`Seeded SSNCEE: ${products.length} products (${published} published, ${products.length - published} drafts).`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}
