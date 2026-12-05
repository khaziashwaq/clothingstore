import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FOLD_FROM, FOLD_TO, fold } from "./fold.ts";

test("the character map pairs one letter with one letter", () => {
  assert.equal([...FOLD_FROM].length, [...FOLD_TO].length);
});

test("app.fold in the migration uses exactly the same map", async () => {
  const sql = await readFile(new URL("../../db/migrations/0008_accent_insensitive_search.sql", import.meta.url), "utf8");
  assert.ok(sql.includes(`'${FOLD_FROM}', '${FOLD_TO}'`), "update the migration (or a new one) when the map changes");
});

test("folds Latin accents and keeps other scripts intact", () => {
  assert.equal(fold("Stüssy"), "stussy");
  assert.equal(fold("Łódź"), "lodz");
  assert.equal(fold("कुर्ता"), "कुर्ता");
});
