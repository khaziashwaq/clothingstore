import assert from "node:assert/strict";
import { test } from "node:test";
import { migrate, migrationFiles } from "../migrate.ts";
import { freshDb } from "./harness.ts";

test("every migration applies to an empty database", async () => {
  const pg = await freshDb();
  const { rows } = await pg.query<{ version: string }>("select version from schema_migrations order by version");
  assert.deepEqual(rows.map((row) => row.version), await migrationFiles());
});

test("running migrations again changes nothing", async () => {
  const pg = await freshDb();
  const ran = await migrate({ exec: (sql) => pg.exec(sql), query: (sql, params) => pg.query(sql, params) as never });
  assert.deepEqual(ran, []);
});

test("every public table has row-level security on", async () => {
  const pg = await freshDb();
  const { rows } = await pg.query<{ relname: string }>(
    `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
       and c.relname <> 'schema_migrations'`,
  );
  assert.deepEqual(rows, []);
});

test("every foreign key column is indexed", async () => {
  const pg = await freshDb();
  const { rows } = await pg.query<{ table_name: string; fk_column: string }>(
    `select c.conrelid::regclass::text as table_name, a.attname as fk_column
     from pg_constraint c
     join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
     join pg_namespace n on n.oid = (select relnamespace from pg_class where oid = c.conrelid)
     where c.contype = 'f' and n.nspname = 'public'
       and not exists (
         select 1 from pg_index i
         where i.indrelid = c.conrelid and i.indkey[0] = a.attnum
       )`,
  );
  assert.deepEqual(rows, []);
});
