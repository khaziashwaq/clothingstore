import assert from "node:assert/strict";
import { test } from "node:test";
import { literal } from "./sql-literal.ts";

test("context ids are inlined only as plain quoted text", () => {
  assert.equal(literal("6f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f"), "'6f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f'");
  assert.equal(literal(""), "''");
  assert.throws(() => literal("x'; drop table stores; --"));
  assert.throws(() => literal("a b"));
});
