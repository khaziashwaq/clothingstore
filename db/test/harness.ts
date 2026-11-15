/**
 * Test database: an in-process Postgres (PGlite) with every migration applied.
 * No network, no Neon branch; each call to freshDb() is a clean database.
 */
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../migrate.ts";

export type TestDb = PGlite;

export async function freshDb(): Promise<TestDb> {
  const pg = new PGlite();
  await migrate({ exec: (sql) => pg.exec(sql), query: (sql, params) => pg.query(sql, params) as never });
  return pg;
}

export type Context = { storeId?: string; userId?: string };

/**
 * Runs `work` the way the app runs a storefront or admin request: as app_user,
 * with the store and signed-in user set for this transaction only. Commits on
 * success, rolls back on error.
 */
export async function as<T>(pg: TestDb, context: Context, work: () => Promise<T>): Promise<T> {
  await pg.exec("begin");
  try {
    await pg.query("select set_config('app.store_id', $1, true), set_config('app.user_id', $2, true)", [
      context.storeId ?? "",
      context.userId ?? "",
    ]);
    await pg.exec("set local role app_user");
    const result = await work();
    await pg.exec("commit");
    return result;
  } catch (error) {
    await pg.exec("rollback");
    throw error;
  }
}

export const uuid = () => crypto.randomUUID();

/** Inserts a store with an owner, as platform setup would (owner role, bypassing RLS). */
export async function seedStore(pg: TestDb, slug: string, status: "draft" | "active" = "active") {
  const ownerId = uuid();
  const { rows } = await pg.query<{ id: string }>(
    "insert into stores (slug, name, status) values ($1, $1, $2) returning id",
    [slug, status],
  );
  const storeId = rows[0].id;
  await pg.query("insert into store_settings (store_id) values ($1)", [storeId]);
  await pg.query("insert into store_members (store_id, user_id, role) values ($1, $2, 'owner')", [storeId, ownerId]);
  return { storeId, ownerId };
}

/** Inserts a published product with one variant holding `stock` units. */
export async function seedProduct(
  pg: TestDb,
  storeId: string,
  { slug = `p-${uuid().slice(0, 8)}`, price = 150000, stock = 1, status = "published" } = {},
) {
  const { rows } = await pg.query<{ id: string }>(
    `insert into products (store_id, slug, title, condition, price, status, published_at)
     values ($1, $2, $2, 'excellent', $3, $4, now()) returning id`,
    [storeId, slug, price, status],
  );
  const productId = rows[0].id;
  const variant = await pg.query<{ id: string }>(
    "insert into product_variants (store_id, product_id, stock_available) values ($1, $2, $3) returning id",
    [storeId, productId, stock],
  );
  return { productId, variantId: variant.rows[0].id };
}
