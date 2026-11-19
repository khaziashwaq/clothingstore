import { test } from "node:test";
import assert from "node:assert/strict";
import { groupIssues } from "./issues.ts";

const piece = (id: string, week: string, available = true) =>
  ({ id, slug: id, title: id, brand: null, price: 100, originalPrice: null, condition: "good" as const, image: null, sizes: [], available, week });

test("groups newest-first listings into weekly issues numbered from the first week", () => {
  const issues = groupIssues([piece("a", "2026-11-16"), piece("b", "2026-11-16", false), piece("c", "2026-11-02")]);
  assert.deepEqual(issues.map((i) => [i.number, i.week, i.pieces.map((p) => p.id), i.available]), [
    [2, "2026-11-16", ["a", "b"], 1],
    [1, "2026-11-02", ["c"], 1],
  ]);
});

test("no listings means no issues", () => {
  assert.deepEqual(groupIssues([]), []);
});

test("labels pad the issue number and print the week in Indian date order", async () => {
  const { issueLabel, weekLabel } = await import("./issues.ts");
  assert.equal(issueLabel(3), "Issue 03");
  assert.equal(weekLabel("2026-11-16"), "16 Nov 2026");
});
