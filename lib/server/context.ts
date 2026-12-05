import type { PoolClient, QueryResultRow } from "pg";
import { transaction } from "./db";
import { literal } from "./sql-literal";

export type RequestContext = { storeId: string | null; userId: string | null };
export type Sql = <T extends QueryResultRow>(text: string, values?: unknown[]) => Promise<T[]>;

/**
 * A `Sql` function over one client. One connection runs one query at a time, so
 * calls are queued: callers can still use Promise.all over several queries in the
 * same transaction without overlapping them on the wire (which pg 9 will reject).
 */
export function queuedSql(client: PoolClient): Sql {
  let queue: Promise<unknown> = Promise.resolve();
  return (text, values = []) => {
    const run = queue.then(() => client.query(text, values));
    queue = run.catch(() => undefined);
    return run.then((result) => result.rows);
  };
}

/**
 * Runs `work` as the restricted app_user role, inside one transaction, with the
 * store and signed-in user set for that transaction only. Row-level security then
 * decides what every query can see and change. Use this for all storefront and
 * admin data access; never query tenant tables on the owner role from a page.
 */
export function withContext<T>(context: RequestContext, work: (sql: Sql) => Promise<T>): Promise<T> {
  // Sent with "begin" in one message (one round trip). A multi-statement message
  // can't carry parameters, so the two ids go in as quoted literals.
  const setup =
    `select set_config('app.store_id', ${literal(context.storeId ?? "")}, true), set_config('app.user_id', ${literal(context.userId ?? "")}, true); ` +
    "set local role app_user";
  return transaction((client) => work(queuedSql(client)), setup);
}
