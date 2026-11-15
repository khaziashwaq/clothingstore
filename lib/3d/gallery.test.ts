import assert from "node:assert/strict";
import { test } from "node:test";
import { GALLERY_SPACING, galleryLayout, restYaw } from "./gallery.ts";

test("lays garments out left to right, centred on zero", () => {
  const slots = galleryLayout(5);
  assert.equal(slots.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(Math.abs(slots[i].x - slots[i - 1].x - GALLERY_SPACING) < 1e-9);
  assert.ok(Math.abs(slots[0].x + slots[4].x) < 1e-9);
  assert.deepEqual(galleryLayout(0), []);
});

test("staggers height and depth, so neighbours never line up", () => {
  const slots = galleryLayout(12);
  for (const slot of slots) {
    assert.ok(Math.abs(slot.y) <= 0.25);
    assert.ok(slot.z <= 0.1 && slot.z >= -0.6);
  }
  for (let i = 1; i < slots.length; i++) assert.ok(Math.abs(slots[i].z - slots[i - 1].z) >= 0.15, `slot ${i}`);
});

test("is the same on every load", () => {
  assert.deepEqual(galleryLayout(8), galleryLayout(8));
});

test("garments drift slowly around a three-quarter turn", () => {
  const slots = galleryLayout(6);
  for (const slot of slots) {
    for (let t = 0; t < 60; t += 0.5) {
      const yaw = restYaw(slot, t);
      assert.ok(yaw > 0.5 && yaw < 1.45, `yaw ${yaw}`);
    }
  }
  // Slow: under a tenth of a radian per second.
  assert.ok(Math.abs(restYaw(slots[0], 1) - restYaw(slots[0], 0)) < 0.1);
});
