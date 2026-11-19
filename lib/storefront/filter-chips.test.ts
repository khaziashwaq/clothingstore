import { test } from "node:test";
import assert from "node:assert/strict";
import { activeFilterChips, parseFilters } from "./filters.ts";

test("each chip removes only its own filter, keeps sort and resets the page", () => {
  const filters = parseFilters({ q: "nike", size: ["M", "L"], condition: "excellent", max: "3000", sort: "price_asc", page: "3" });
  const chips = activeFilterChips(filters);
  assert.deepEqual(chips.map((c) => c.label), ["“nike”", "Size M", "Size L", "Excellent", "Up to ₹3000"]);
  assert.equal(chips[1].href, "/shop?q=nike&size=L&condition=excellent&max=3000&sort=price_asc");
  assert.equal(chips[0].href, "/shop?size=M&size=L&condition=excellent&max=3000&sort=price_asc");
});

test("a category chip uses its display name when given", () => {
  const chips = activeFilterChips(parseFilters({ category: "puffers" }), "Puffers");
  assert.deepEqual(chips, [{ label: "Puffers", href: "/shop" }]);
});

test("no filters, no chips", () => {
  assert.deepEqual(activeFilterChips(parseFilters({ sort: "popular" })), []);
});
