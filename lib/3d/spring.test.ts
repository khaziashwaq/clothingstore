import assert from "node:assert/strict";
import { test } from "node:test";
import { createSpring, stepSpring } from "./spring.ts";

const run = (seconds: number, dt = 1 / 60, target = 1) => {
  const spring = createSpring(0);
  let peak = 0;
  for (let t = 0; t < seconds; t += dt) {
    stepSpring(spring, target, dt);
    peak = Math.max(peak, spring.x);
  }
  return { spring, peak };
};

test("settles on the target", () => {
  const { spring } = run(2);
  assert.ok(Math.abs(spring.x - 1) < 1e-3);
  assert.ok(Math.abs(spring.v) < 1e-2);
});

test("overshoots a little before settling (stiffness 120, damping 14)", () => {
  const { peak } = run(2);
  assert.ok(peak > 1.02 && peak < 1.15, `peak ${peak}`);
});

test("stays stable with a long frame", () => {
  const { spring } = run(2, 1 / 10);
  assert.ok(Math.abs(spring.x - 1) < 1e-2);
});

test("reports its acceleration for the last step", () => {
  const spring = createSpring(0);
  stepSpring(spring, 1, 1 / 60);
  assert.ok(spring.a > 0);
});
