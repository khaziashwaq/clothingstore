import assert from "node:assert/strict";
import { test } from "node:test";
import { freshDb } from "./harness.ts";

test("search matches accented titles and brands from plain typing", async () => {
  const pg = await freshDb();
  const { rows } = await pg.query<{ hit: boolean }>(
    `select (setweight(to_tsvector('simple', app.fold('Stüssy World Tour Polo')), 'A')) @@ to_tsquery('simple', 'stussy:*') as hit`,
  );
  assert.equal(rows[0].hit, true);
  const [{ folded }] = (await pg.query<{ folded: string }>("select app.fold('Crème BRÛLÉE') as folded")).rows;
  assert.equal(folded, "creme brulee");
});
