/**
 * Applies db/migrations/*.sql in name order, each in its own transaction, and
 * records them in public.schema_migrations. Already-applied files are skipped.
 *
 *   npm run db:migrate          # against DATABASE_URL_UNPOOLED from .env.local
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type SqlRunner = {
  /** Runs one or more statements with no parameters. */
  exec(sql: string): Promise<unknown>;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

const MIGRATIONS_DIR = path.join(import.meta.dirname, "migrations");

export async function migrationFiles(): Promise<string[]> {
  return (await readdir(MIGRATIONS_DIR)).filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
}

export async function migrate(db: SqlRunner, log: (line: string) => void = () => {}): Promise<string[]> {
  await db.exec(`create table if not exists public.schema_migrations (
    version text primary key,
    applied_at timestamptz not null default now()
  )`);
  const { rows } = await db.query<{ version: string }>("select version from public.schema_migrations");
  const applied = new Set(rows.map((row) => row.version));
  const ran: string[] = [];

  for (const file of await migrationFiles()) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec("begin");
    try {
      await db.exec(sql);
      await db.query("insert into public.schema_migrations (version) values ($1)", [file]);
      await db.exec("commit");
    } catch (error) {
      await db.exec("rollback");
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`, { cause: error });
    }
    ran.push(file);
    log(`applied ${file}`);
  }
  return ran;
}

// CLI entry: node --env-file=.env.local db/migrate.ts
if (import.meta.main) {
  const { Client } = await import("pg");
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set. Run `npx neon env pull` first.");
  // Migrations need a direct (non-pooled) connection.
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    // One migrator at a time, even if two deploys start together.
    await client.query("select pg_advisory_lock(hashtext('schema_migrations'))");
    const ran = await migrate(
      { exec: (sql) => client.query(sql), query: (sql, params) => client.query(sql, params) as never },
      console.log,
    );
    console.log(ran.length ? `${ran.length} migration(s) applied.` : "Database is up to date.");
  } finally {
    await client.end();
  }
}
