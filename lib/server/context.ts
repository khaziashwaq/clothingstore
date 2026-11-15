import type { QueryResultRow } from "pg";
import { transaction } from "./db";

export type RequestContext = { storeId: string | null; userId: string | null };
export type Sql = <T extends QueryResultRow>(text: string, values?: unknown[]) => Promise<T[]>;

/**
 * Runs `work` as the restricted app_user role, inside one transaction, with the
 * store and signed-in user set for that transaction only. Row-level security then
 * decides what every query can see and change. Use this for all storefront and
 * admin data access; never query tenant tables on the owner role from a page.
 */
export function withContext<T>(context: RequestContext, work: (sql: Sql) => Promise<T>): Promise<T> {
  return transaction(async (client) => {
    await client.query("select set_config('app.store_id', $1, true), set_config('app.user_id', $2, true)", [
      context.storeId ?? "",
      context.userId ?? "",
    ]);
    await client.query("set local role app_user");
    // One connection runs one query at a time. Queue calls so callers can still
    // use Promise.all over several queries in the same transaction.
    let queue: Promise<unknown> = Promise.resolve();
    const sql: Sql = (text, values = []) => {
      const run = queue.then(() => client.query(text, values));
      queue = run.catch(() => undefined);
      return run.then((result) => result.rows);
    };
    return work(sql);
  });
}
