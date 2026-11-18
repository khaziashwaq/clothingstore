import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth/server";
import { matchHost } from "@/lib/tenant/host";
import { withContext, type RequestContext, type Sql } from "./context";
import { serverEnv } from "./env";
import { memo } from "./memo";

export type Store = { id: string; slug: string; name: string; status: "draft" | "active" | "suspended" };

/** The signed-in user's id, or null. Cached for the request. */
export const currentUserId = cache(async (): Promise<string | null> => {
  const { data } = await auth.getSession();
  return data?.user?.id ?? null;
});

// Active stores by host. Drafts are visible only to their staff, so they are never shared.
const storesByHost = memo<Store | null>(60_000);

/**
 * The store this request is for, from its host, or null on the platform domain or
 * an unknown host. Draft stores resolve only for their own staff.
 */
export const currentStore = cache(async (): Promise<Store | null> => {
  const env = serverEnv();
  const match = matchHost((await headers()).get("host"), env.platformDomain);
  const userId = await currentUserId();

  let where: string;
  let value: string;
  if (match.kind === "subdomain") [where, value] = ["slug = $1", match.slug];
  else if (match.kind === "custom") [where, value] = ["custom_domain = $1", match.domain];
  else if (env.devStoreSlug) [where, value] = ["slug = $1", env.devStoreSlug];
  else return null;

  const lookup = async () => (await withContext({ storeId: null, userId }, (sql) =>
    sql<Store>(`select id, slug, name, status from stores where ${where} and status <> 'suspended'`, [value]),
  ))[0] ?? null;
  return storesByHost.get(`${where}:${value}`, lookup, (store) => store?.status === "active");
});

/** Forgets cached stores, e.g. after a store's name changes. */
export const forgetStores = () => storesByHost.clear();

/** Runs queries for the current store and user under row-level security. */
export async function storeQuery<T>(work: (sql: Sql, context: RequestContext & { store: Store }) => Promise<T>) {
  const store = await currentStore();
  if (!store) throw new Error("No store for this host");
  const context = { storeId: store.id, userId: await currentUserId() };
  return withContext(context, (sql) => work(sql, { ...context, store }));
}
