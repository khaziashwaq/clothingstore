import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ACTIVE_FORWARD,
  ACTIVE_SCALE,
  NEIGHBOUR_SWING,
  SIDE_ANGLE,
  hangerKind,
  SLIDE_GAP,
  packedPositions,
  railExtent,
  railOffset,
  railPositions,
  restTilt,
  slideOffset,
  targetPose,
} from "./rail.ts";

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("hangerKind picks clip for legs, hood for hooded tops", () => {
  assert.equal(hangerKind({ category: "Pants" }), "clip");
  assert.equal(hangerKind({ category: "Denim" }), "clip");
  assert.equal(hangerKind({ category: "Puffers", hooded: true }), "hood");
  assert.equal(hangerKind({ category: "Tees" }), "shoulder");
});

test("railPositions centres garments on zero", () => {
  assert.deepEqual(railPositions(3, 1), [-1, 0, 1]);
  assert.deepEqual(railPositions(0), []);
});

test("restTilt is deterministic and small", () => {
  assert.equal(restTilt(4), restTilt(4));
  for (let i = 0; i <= 20; i++) assert.ok(Math.abs(restTilt(i)) <= 0.03);
});

test("packedPositions: neighbours touch with a fixed gap, centred on zero", () => {
  const xs = packedPositions([0.2, 0.4, 0.2], 0.1);
  assert.deepEqual(xs.map((x) => Math.round(x * 1000) / 1000), [-0.4, 0, 0.4]);
  assert.deepEqual(packedPositions([], 0.1), []);
});

test("railExtent: thicker garments take more rail", () => {
  assert.ok(railExtent(0.22) > railExtent(0.08));
  assert.ok(railExtent(0) > 0);
});

test("slideOffset pushes neighbours apart, less with distance", () => {
  assert.equal(slideOffset(3, null), 0);
  assert.equal(slideOffset(3, 3), 0);
  assert.ok(slideOffset(4, 3) > 0);
  assert.ok(slideOffset(2, 3) < 0);
  close(slideOffset(4, 3), -slideOffset(2, 3));
  assert.ok(slideOffset(6, 3) < slideOffset(4, 3));
  // Garments further out never catch up with nearer ones by more than the gap.
  for (let d = 1; d < 12; d++) assert.ok(slideOffset(3 + d, 3) - slideOffset(4 + d, 3) <= SLIDE_GAP);
});

test("targetPose: resting garment hangs side-on", () => {
  const pose = targetPose(2, null, 5);
  close(pose.yaw, SIDE_ANGLE);
  assert.equal(pose.x, 5);
  assert.equal(pose.z, 0);
  assert.equal(pose.scale, 1);
});

test("targetPose: neighbours slide by slideOffset", () => {
  close(targetPose(3, 2, 5).x, 5 + slideOffset(3, 2));
});

test("targetPose: active garment faces the camera", () => {
  const pose = targetPose(2, 2, 5);
  assert.equal(pose.yaw, 0);
  assert.equal(pose.x, 5);
  assert.equal(pose.z, ACTIVE_FORWARD);
  assert.equal(pose.scale, ACTIVE_SCALE);
});

test("targetPose: only direct neighbours swing away", () => {
  close(targetPose(3, 2, 5).yaw, SIDE_ANGLE + NEIGHBOUR_SWING);
  close(targetPose(1, 2, 5).yaw, SIDE_ANGLE - NEIGHBOUR_SWING);
  close(targetPose(5, 2, 5).yaw, SIDE_ANGLE);
});

test("railOffset drifts with scroll and clamps", () => {
  assert.equal(railOffset({ progress: 0.5, user: 0, max: 10, reduced: false }), 4);
  assert.equal(railOffset({ progress: 1, user: 50, max: 10, reduced: false }), 10);
  assert.equal(railOffset({ progress: 0, user: -3, max: 10, reduced: false }), 0);
  assert.equal(railOffset({ progress: 0.9, user: 2, max: 10, reduced: true }), 2);
});
