import assert from "node:assert/strict";
import { test } from "node:test";
import { loopArea, orientLoops, resampleLoop, traceContours } from "./contour.ts";

const grid = (w: number, h: number, inside: (x: number, y: number) => boolean) => {
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) alpha[y * w + x] = inside(x, y) ? 255 : 0;
  return alpha;
};

test("traces one closed loop around a block", () => {
  const alpha = grid(9, 9, (x, y) => x >= 2 && x <= 6 && y >= 2 && y <= 6);
  const loops = traceContours(alpha, 9, 9);
  assert.equal(loops.length, 1);
  for (const [x, y] of loops[0]) {
    assert.ok(x >= 1.4 && x <= 6.6 && y >= 1.4 && y <= 6.6);
  }
  // Pixel centres 2…6 with the boundary halfway out: a 5×5 square, less its cut corners.
  assert.ok(Math.abs(Math.abs(loopArea(loops[0])) - 25) < 1);
});

test("traces separate shapes separately, including at the image border", () => {
  const alpha = grid(10, 6, (x) => x <= 2 || x >= 7);
  assert.equal(traceContours(alpha, 10, 6).length, 2);
});

test("orientLoops puts the outside on the right of travel", () => {
  const alpha = grid(9, 9, (x, y) => x >= 2 && x <= 6 && y >= 2 && y <= 6);
  const inside = (x: number, y: number) => x >= 1.5 && x <= 6.5 && y >= 1.5 && y <= 6.5;
  const [loop] = orientLoops(traceContours(alpha, 9, 9), inside);
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    // Right of travel in y-down pixel space.
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const mx = (ax + bx) / 2 + nx * 0.4;
    const my = (ay + by) / 2 + ny * 0.4;
    assert.ok(!inside(mx, my), `point ${i} faces inward`);
  }
});

test("resampleLoop spaces points evenly", () => {
  const square: [number, number][] = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ];
  const out = resampleLoop(square, 1);
  assert.equal(out.length, 16);
});
