import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { serverEnv } from "./env";

// One pool per server instance, reused across requests and hot reloads.
const globalForDb = globalThis as typeof globalThis & { dbPool?: Pool };

export function db(): Pool {
  if (!globalForDb.dbPool) {
    // The pooled (-pooler) URL: right for app traffic on serverless hosts.
    const pool = new Pool({ connectionString: withFullTlsVerification(serverEnv().databaseUrl), max: 5 });
    // On Vercel Fluid compute, idle connections are released before the instance suspends.
    attachDatabasePool(pool);
    globalForDb.dbPool = pool;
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

/** Runs `work` in a transaction, committing on success and rolling back on any error. */
export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db().connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
