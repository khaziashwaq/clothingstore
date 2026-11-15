import assert from "node:assert/strict";
import { test } from "node:test";
import { canTransition, nextStatuses } from "./order-status.ts";

test("orders move forward through fulfilment", () => {
  assert.ok(canTransition("confirmed", "packed", false));
  assert.ok(canTransition("packed", "shipped", false));
  assert.ok(canTransition("shipped", "delivered", false));
});

test("orders cannot jump backwards or skip shipping", () => {
  assert.equal(canTransition("delivered", "confirmed", false), false);
  assert.equal(canTransition("confirmed", "delivered", false), false);
  assert.equal(canTransition("shipped", "cancelled", false), false);
});

test("only online-paid orders can be refunded, and only once cancelled or returned", () => {
  assert.ok(canTransition("cancelled", "refunded", true));
  assert.equal(canTransition("cancelled", "refunded", false), false);
  assert.equal(canTransition("confirmed", "refunded", true), false);
  assert.deepEqual(nextStatuses("refunded", true), []);
});
