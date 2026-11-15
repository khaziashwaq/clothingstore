import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import {
  DEPTH_FRACTION,
  createFabricGeometry,
  createGarmentForm,
  createRimGeometry,
  distanceField,
  garmentTypeFor,
  smoothstep,
} from "./fabric.ts";

const W = 1;
const H = 1.2;
const SEG = 48;
const row = (r: number, c: number) => r * (SEG + 1) + c;
const mid = row(SEG / 2, SEG / 2);
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("garmentTypeFor: an explicit type wins, otherwise the category decides", () => {
  assert.equal(garmentTypeFor({ type: "longsleeve", category: "Tees" }), "longsleeve");
  assert.equal(garmentTypeFor({ category: "Puffers" }), "puffer");
  assert.equal(garmentTypeFor({ category: "Tees" }), "tee");
  assert.equal(garmentTypeFor({ category: "Jerseys" }), "jersey");
  assert.equal(garmentTypeFor({ category: "Jackets" }), "jacket");
  assert.equal(garmentTypeFor({ category: "Denim" }), "pants");
  assert.equal(garmentTypeFor({ category: "Pants" }), "pants");
});

test("max depth is a share of garment height: tees thin, puffers thick", () => {
  for (const type of ["tee", "jersey", "longsleeve", "pants"] as const) {
    assert.ok(DEPTH_FRACTION[type] >= 0.02 && DEPTH_FRACTION[type] <= 0.03, type);
  }
  near(DEPTH_FRACTION.jacket, 0.06);
  near(DEPTH_FRACTION.puffer, 0.12);
  near(createGarmentForm({ type: "tee", width: W, height: H }).maxDepth, DEPTH_FRACTION.tee * H);
});

test("smoothstep clamps and eases", () => {
  assert.equal(smoothstep(0, 1, -1), 0);
  assert.equal(smoothstep(0, 1, 2), 1);
  near(smoothstep(0, 1, 0.5), 0.5);
});

test("plateau profile: a thin rim at the edge, flat through the body", () => {
  const form = createGarmentForm({ type: "jacket", width: W, height: H });
  assert.ok(form.edgeWidth >= 0.03 * W && form.edgeWidth <= 0.05 * W);
  const y = -0.5 * H;
  near(form.halfDepthAt(0, y), form.rimRadius);
  near(form.halfDepthAt(form.edgeWidth, y), form.maxDepth / 2);
  near(form.halfDepthAt(3 * form.edgeWidth, y), form.maxDepth / 2);
  assert.ok(form.rimRadius < form.maxDepth / 2);
});

test("thick garments get a rounder rim, so the edge never sits recessed", () => {
  const puffer = createGarmentForm({ type: "puffer", width: W, height: H });
  const tee = createGarmentForm({ type: "tee", width: W, height: H });
  assert.ok(puffer.rimRadius / (puffer.maxDepth / 2) > 0.6);
  near(tee.rimRadius / (tee.maxDepth / 2), 0.35);
});

test("the hem is a touch thicker than the body", () => {
  const form = createGarmentForm({ type: "tee", width: W, height: H });
  const body = form.halfDepthAt(1, -0.5 * H);
  const hem = form.halfDepthAt(1, -0.99 * H);
  assert.ok(hem > body && hem < body * 1.4);
});

test("only puffers get baffle ridges", () => {
  const depths = (type: "puffer" | "jacket") => {
    const form = createGarmentForm({ type, width: W, height: H });
    return Array.from({ length: 40 }, (_, i) => form.halfDepthAt(1, -(0.2 + i * 0.01) * H));
  };
  const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
  assert.ok(spread(depths("puffer")) > 0.005);
  assert.ok(spread(depths("jacket")) < 1e-9);
});

test("the hem flares out 1–2%, the shoulders don't", () => {
  const form = createGarmentForm({ type: "tee", width: W, height: H });
  const flare = form.surfaceAt(0.5, -H).x / 0.5;
  assert.ok(flare >= 1.01 && flare <= 1.02, `flare ${flare}`);
  near(form.surfaceAt(0.5, 0).x, 0.5);
});

test("drape folds run vertically and stay subtle", () => {
  const form = createGarmentForm({ type: "tee", width: W, height: H });
  const zs = Array.from({ length: 41 }, (_, i) => form.surfaceAt(-0.4 + i * 0.02, -0.7 * H).z);
  const spread = Math.max(...zs) - Math.min(...zs);
  assert.ok(spread > 0.002 && spread < 0.03, `spread ${spread}`);
});

const sheets = (type: "tee" | "puffer", distance: number) => {
  const form = createGarmentForm({ type, width: W, height: H });
  const options = { form, segments: SEG, segmentsY: SEG, distanceAt: () => distance };
  return {
    form,
    front: createFabricGeometry({ ...options, side: "front" }),
    back: createFabricGeometry({ ...options, side: "back" }),
  };
};

test("front and back sheets sit maxDepth apart in the body", () => {
  const { form, front, back } = sheets("tee", 0.5);
  near(front.getAttribute("position").getZ(mid) - back.getAttribute("position").getZ(mid), form.maxDepth, 1e-4);
});

test("at the outline the sheets close down to the rim", () => {
  const { form, front, back } = sheets("puffer", 0);
  near(front.getAttribute("position").getZ(mid) - back.getAttribute("position").getZ(mid), 2 * form.rimRadius, 1e-4);
});

test("a tee is nearly flat from the side", () => {
  const { front, back } = sheets("tee", 0.5);
  const gap = front.getAttribute("position").getZ(mid) - back.getAttribute("position").getZ(mid);
  assert.ok(gap < 0.03 * H);
});

test("the back sheet faces away from the camera", () => {
  const { front, back } = sheets("tee", 0.5);
  const n = new Vector3();
  n.fromBufferAttribute(front.getAttribute("normal"), mid);
  assert.ok(n.z > 0.9);
  n.fromBufferAttribute(back.getAttribute("normal"), mid);
  assert.ok(n.z < -0.9);
});

test("the rim is a half-round tube along the outline, no thicker than the rim radius", () => {
  const form = createGarmentForm({ type: "jacket", width: W, height: H });
  // A square outline, counter-clockwise in world space, so outward is to the right of travel.
  const loop: [number, number][] = [
    [-0.3, -0.9],
    [0.3, -0.9],
    [0.3, -0.3],
    [-0.3, -0.3],
  ];
  const around = 8;
  const rim = createRimGeometry(form, [loop], around);
  const pos = rim.getAttribute("position");
  assert.equal(pos.count, (loop.length + 1) * (around + 1));
  for (let i = 0; i < pos.count; i++) {
    const surface = form.surfaceAt(0, pos.getY(i));
    assert.ok(Math.abs(pos.getZ(i)) <= form.rimRadius + Math.abs(surface.z) + 0.03);
  }
  rim.computeBoundingBox();
  assert.ok(rim.boundingBox!.max.y <= -0.3 + form.rimRadius + 1e-6);
  assert.ok(rim.boundingBox!.max.y > -0.3);
});

test("distanceField measures pixels to the nearest outside pixel", () => {
  const w = 7;
  const alpha = new Uint8Array(w * w);
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) alpha[y * w + x] = 255;
  const field = distanceField(alpha, w, w);
  assert.equal(field[0], 0);
  assert.equal(field[1 * w + 1], 1);
  assert.equal(field[3 * w + 3], 3);
});
