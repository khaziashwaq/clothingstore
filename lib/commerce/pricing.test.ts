import assert from "node:assert/strict";
import { test } from "node:test";
import { computeTotals, couponProblem, type Coupon } from "./pricing.ts";

const lines = [
  { productId: "a", unitPrice: 150000, quantity: 1 },
  { productId: "b", unitPrice: 50000, quantity: 2 },
];
const ship = { flat_rate: 10000, free_over: null };
const coupon = (over: Partial<Coupon> = {}): Coupon => ({
  kind: "percent", value: 10, minOrder: 0, productIds: null, startsAt: null, expiresAt: null, active: true, remainingUses: null, ...over,
});
const now = new Date("2026-11-15T12:00:00Z");

test("adds lines and flat shipping", () => {
  assert.deepEqual(computeTotals(lines, ship), { subtotal: 250000, discount: 0, shipping: 10000, total: 260000 });
});

test("free shipping over the threshold is judged after the discount", () => {
  const free = { flat_rate: 10000, free_over: 240000 };
  assert.equal(computeTotals(lines, free).shipping, 0);
  assert.equal(computeTotals(lines, free, coupon({ value: 10 }), now).shipping, 10000);
});

test("percentage and fixed discounts, never more than the eligible amount", () => {
  assert.equal(computeTotals(lines, ship, coupon({ value: 10 }), now).discount, 25000);
  assert.equal(computeTotals(lines, ship, coupon({ kind: "fixed", value: 30000 }), now).discount, 30000);
  assert.equal(computeTotals(lines, ship, coupon({ kind: "fixed", value: 9_999_999 }), now).discount, 250000);
});

test("product-specific coupons discount only those products", () => {
  assert.equal(computeTotals(lines, ship, coupon({ value: 50, productIds: ["b"] }), now).discount, 50000);
  assert.equal(couponProblem(coupon({ productIds: ["z"] }), lines, now), "no_eligible_items");
});

test("rejects coupons that are inactive, early, expired, used up or below minimum", () => {
  assert.equal(couponProblem(coupon({ active: false }), lines, now), "inactive");
  assert.equal(couponProblem(coupon({ startsAt: new Date("2027-01-01") }), lines, now), "not_started");
  assert.equal(couponProblem(coupon({ expiresAt: new Date("2026-11-15T12:00:00Z") }), lines, now), "expired");
  assert.equal(couponProblem(coupon({ remainingUses: 0 }), lines, now), "used_up");
  assert.equal(couponProblem(coupon({ minOrder: 300000 }), lines, now), "minimum_not_met");
  assert.equal(computeTotals(lines, ship, coupon({ minOrder: 300000 }), now).discount, 0);
});

test("an empty bag costs nothing, not even shipping", () => {
  assert.deepEqual(computeTotals([], ship), { subtotal: 0, discount: 0, shipping: 0, total: 0 });
});
