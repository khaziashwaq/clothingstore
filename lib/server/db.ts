import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { serverEnv } from "./env";

// One pool per server instance, reused across requests and hot reloads.
const globalForDb = globalThis as typeof globalThis & { dbPool?: Pool; dbPoolConfig?: string };

// A page runs its queries in parallel, about a dozen transactions for the homepage;
// fewer connections than that makes them queue. Opening a connection costs several
// round trips (TLS, auth), so idle ones are kept for two minutes, not reopened per click.
const POOL = { max: 15, idleTimeoutMillis: 120_000 };

export function db(): Pool {
  // A hot reload keeps the old pool; rebuild it if its settings have changed.
  if (globalForDb.dbPool && globalForDb.dbPoolConfig !== JSON.stringify(POOL)) {
    void globalForDb.dbPool.end().catch(() => undefined);
    globalForDb.dbPool = undefined;
  }
  if (!globalForDb.dbPool) {
    // The pooled (-pooler) URL: right for app traffic on serverless hosts.
    const pool = new Pool({ connectionString: withFullTlsVerification(serverEnv().databaseUrl), ...POOL });
    // Neon closes idle connections (and a laptop that slept leaves dead ones behind).
    // pg removes the client from the pool; without a listener the error would crash the process.
    pool.on("error", (error) => console.warn("Idle database connection closed:", error.message));
    // On Vercel Fluid compute, idle connections are released before the instance suspends.
    attachDatabasePool(pool);
    globalForDb.dbPool = pool;
    globalForDb.dbPoolConfig = JSON.stringify(POOL);
  }
  return globalForDb.dbPool;
}

/** Neon URLs say sslmode=require; pg treats that as verify-full today. Say so explicitly. */
function withFullTlsVerification(url: string) {
  const parsed = new URL(url);
  if (["prefer", "require", "verify-ca"].includes(parsed.searchParams.get("sslmode") ?? "")) {
    parsed.searchParams.set("sslmode", "verify-full");
  }
  return parsed.toString();
}

export async function query<T extends QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> {
  const result = await db().query<T>(text, values);
  return result.rows;
}

/**
 * Checks out a client with a transaction open. A pooled connection can be dead
 * (closed by the server while idle); nothing has run on it yet, so retry once on a
 * fresh one.
 */
async function begin(setup = "", attempt = 1): Promise<{ client: PoolClient; done: (error?: unknown) => void }> {
  const client = await db().connect();
  // A connection that drops mid-request fails its queries and also emits "error";
  // pg only listens while the client sits idle in the pool, so listen while it's out.
  const onError = (error: Error) => console.warn("Database connection lost:", error.message);
  client.on("error", onError);
  // Releasing with an error destroys the client instead of returning it to the pool.
  const done = (error?: unknown) => {
    client.off("error", onError);
    client.release(error instanceof Error ? error : error ? new Error(String(error)) : undefined);
  };
  try {
    // Opening statements travel with "begin" as one message: one round trip, not several.
    await client.query(setup ? `begin; ${setup}` : "begin");
    return { client, done };
  } catch (error) {
    done(error);
    if (attempt === 1 && isConnectionError(error)) return begin(setup, 2);
    throw error;
  }
}

const isConnectionError = (error: unknown) =>
  error instanceof Error &&
  (/ECONNRESET|EPIPE|ETIMEDOUT|Connection terminated|not queryable/i.test(`${(error as { code?: string }).code ?? ""} ${error.message}`) ||
    ["57P01", "08000", "08003", "08006"].includes((error as { code?: string }).code ?? ""));

/**
 * Runs `work` in a transaction, committing on success and rolling back on any error.
 * `setup` is parameter-free SQL run right after "begin" in the same round trip.
 */
export async function transaction<T>(work: (client: PoolClient) => Promise<T>, setup = ""): Promise<T> {
  const { client, done } = await begin(setup);
  try {
    const result = await work(client);
    await client.query("commit");
    done();
    return result;
  } catch (error) {
    // A failed rollback means the connection is unusable; the original error matters more.
    await client.query("rollback").catch(() => undefined);
    done(error);
    throw error;
  }
}
