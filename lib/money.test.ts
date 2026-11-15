import assert from "node:assert/strict";
import { test } from "node:test";
import { discountPercent, formatPaise } from "./money.ts";

test("formats paise as rupees, Indian grouping, no stray decimals", () => {
  assert.equal(formatPaise(550000), "₹5,500");
  assert.equal(formatPaise(12345678), "₹1,23,456.78");
  assert.equal(formatPaise(0), "₹0");
});

test("discount is shown only when the original price is higher", () => {
  assert.equal(discountPercent(150000, 200000), 25);
  assert.equal(discountPercent(150000, 150000), null);
  assert.equal(discountPercent(150000, null), null);
  assert.equal(discountPercent(99, 300), 67);
});
