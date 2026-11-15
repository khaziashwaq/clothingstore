import assert from "node:assert/strict";
import { test } from "node:test";
import { safeRedirect } from "./redirect.ts";

test("keeps same-site paths and rejects everything else", () => {
  assert.equal(safeRedirect("/wishlist"), "/wishlist");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, undefined]) {
    assert.equal(safeRedirect(bad), "/account", String(bad));
  }
});
