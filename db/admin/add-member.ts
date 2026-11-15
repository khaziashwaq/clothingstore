/**
 * Platform operator: gives an existing account access to a store's admin.
 * The person signs up on the store first (/auth/sign-up), then:
 *
 *   npm run store:add-member -- --store rewear --email owner@example.com --role owner
 *
 * Pass --platform-admin instead of --store to make someone a platform administrator.
 */
import { parseArgs } from "node:util";
import pg from "pg";

const { values } = parseArgs({
  options: { store: { type: "string" }, email: { type: "string" }, role: { type: "string", default: "owner" }, "platform-admin": { type: "boolean", default: false } },
});
if (!values.email || (!values.store && !values["platform-admin"])) throw new Error("Usage: --email <email> (--store <slug> --role owner|staff | --platform-admin)");
if (!["owner", "staff"].includes(values.role!)) throw new Error("Role must be owner or staff");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();
try {
  const user = (await client.query<{ id: string }>('select id from neon_auth."user" where lower(email) = lower($1)', [values.email])).rows[0];
  if (!user) throw new Error(`No account for ${values.email}. They need to sign up on the store first.`);
  if (values["platform-admin"]) {
    await client.query("insert into platform_admins (user_id) values ($1) on conflict do nothing", [user.id]);
    console.log(`${values.email} is now a platform administrator.`);
  } else {
    const store = (await client.query<{ id: string }>("select id from stores where slug = $1", [values.store])).rows[0];
    if (!store) throw new Error(`No store with slug ${values.store}.`);
    await client.query(
      "insert into store_members (store_id, user_id, role) values ($1, $2, $3) on conflict (store_id, user_id) do update set role = excluded.role",
      [store.id, user.id, values.role],
    );
    console.log(`${values.email} is now ${values.role} of ${values.store}.`);
  }
} finally {
  await client.end();
}
