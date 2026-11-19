/**
 * Platform operator: creates a store.
 *
 *   npm run store:create -- --slug rewear --name "ReWear Studio" [--theme vintage_editorial|minimal_streetwear|playful_thrift|y2k_archive|indie_sleaze|underground_archive] [--activate]
 *
 * The store starts as a draft unless --activate is passed. Afterwards:
 *   1. add its owner:     npm run store:add-member -- --store rewear --email owner@example.com --role owner
 *   2. trust its address in Neon Auth:  npx neon neon-auth domain add https://rewear.<PLATFORM_DOMAIN>
 */
import { parseArgs } from "node:util";
import pg from "pg";

const { values } = parseArgs({
  options: { slug: { type: "string" }, name: { type: "string" }, theme: { type: "string", default: "minimal_streetwear" }, activate: { type: "boolean", default: false } },
});
if (!values.slug || !values.name) throw new Error('Usage: --slug <slug> --name "<Store name>" [--theme <theme>] [--activate]');
if (!["vintage_editorial", "minimal_streetwear", "playful_thrift", "y2k_archive", "indie_sleaze", "underground_archive"].includes(values.theme!)) throw new Error("Unknown theme");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();
try {
  await client.query("begin");
  const { rows } = await client.query<{ id: string }>(
    "insert into stores (slug, name, status) values ($1, $2, $3) returning id",
    [values.slug, values.name, values.activate ? "active" : "draft"],
  );
  await client.query("insert into store_settings (store_id, theme) values ($1, $2)", [rows[0].id, values.theme]);
  await client.query("commit");
  console.log(`Created store "${values.name}" (${values.slug}), ${values.activate ? "active" : "draft"}.`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}
