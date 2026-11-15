import assert from "node:assert/strict";
import { test } from "node:test";
import { filtersToSearch, parseFilters } from "./filters.ts";

test("reads every filter from the URL", () => {
  const f = parseFilters({
    q: " levis 501 ", category: "denim", brand: ["Levi's", "Lee"], size: "M",
    condition: ["excellent", "bogus"], min: "500", max: "3000", sold: "1", sort: "price_asc", page: "2",
  });
  assert.deepEqual(f, {
    q: "levis 501", category: "denim", brands: ["Levi's", "Lee"], sizes: ["M"], conditions: ["excellent"],
    minPrice: 500, maxPrice: 3000, includeSold: true, sort: "price_asc", page: 2,
  });
});

test("drops anything invalid instead of failing", () => {
  const f = parseFilters({ category: "../etc", min: "-1", max: "abc", sort: "random()", page: "0" });
  assert.equal(f.category, null);
  assert.equal(f.minPrice, null);
  assert.equal(f.maxPrice, null);
  assert.equal(f.sort, "newest");
  assert.equal(f.page, 1);
});

test("caps runaway input", () => {
  const f = parseFilters({ q: "x".repeat(500), brand: Array.from({ length: 50 }, (_, i) => `b${i}`) });
  assert.equal(f.q.length, 100);
  assert.equal(f.brands.length, 20);
});

test("round-trips through the URL, leaving out defaults", () => {
  const f = parseFilters({ category: "tees", size: ["S", "M"], sort: "newest", page: "1" });
  assert.equal(filtersToSearch(f), "?category=tees&size=S&size=M");
  assert.deepEqual(parseFilters(Object.fromEntries(new URLSearchParams("category=tees&size=S")) as never).sizes, ["S"]);
});
