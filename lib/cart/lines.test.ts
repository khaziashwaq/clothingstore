import assert from "node:assert/strict";
import { test } from "node:test";
import { addLine, cartCount, parseCart, setQuantity } from "./lines.ts";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

test("ignores tampered or broken saved carts", () => {
  assert.deepEqual(parseCart("nope"), []);
  assert.deepEqual(parseCart([{ variantId: "x", quantity: 1 }, { variantId: A, quantity: -2 }, { variantId: A, quantity: 1.5 }, null]), []);
});

test("merges duplicates and caps quantities", () => {
  assert.deepEqual(parseCart([{ variantId: A, quantity: 8 }, { variantId: A, quantity: 8 }]), [{ variantId: A, quantity: 10 }]);
});

test("adds, updates and removes lines", () => {
  let lines = addLine([], A);
  lines = addLine(lines, B, 2);
  lines = addLine(lines, A);
  assert.deepEqual(lines, [{ variantId: A, quantity: 2 }, { variantId: B, quantity: 2 }]);
  lines = setQuantity(lines, A, 0);
  assert.deepEqual(lines, [{ variantId: B, quantity: 2 }]);
  assert.equal(cartCount(lines), 2);
});
