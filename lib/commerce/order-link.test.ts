import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidOrderLink, orderLinkToken } from "./order-link.ts";

const key = "k".repeat(40);
const id = "11111111-1111-4111-8111-111111111111";

test("a link opens only the order it was made for", () => {
  const token = orderLinkToken(id, key);
  assert.equal(isValidOrderLink(id, token, key), true);
  assert.equal(isValidOrderLink("22222222-2222-4222-8222-222222222222", token, key), false);
  assert.equal(isValidOrderLink(id, token.slice(0, -1) + "x", key), false);
  assert.equal(isValidOrderLink(id, undefined, key), false);
  assert.equal(isValidOrderLink(id, token, "z".repeat(40)), false);
});
