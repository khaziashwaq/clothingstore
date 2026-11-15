import assert from "node:assert/strict";
import { test } from "node:test";
import { canUseWebGL } from "./webgl.ts";

test("true when a WebGL2 context is available", () => {
  assert.equal(canUseWebGL(() => ({ getContext: () => ({}) })), true);
});

test("false when the context is refused", () => {
  assert.equal(canUseWebGL(() => ({ getContext: () => null })), false);
});

test("false when creating the canvas throws", () => {
  assert.equal(
    canUseWebGL(() => {
      throw new Error("no canvas");
    }),
    false,
  );
});

test("false when there is no canvas", () => {
  assert.equal(canUseWebGL(() => null), false);
});
