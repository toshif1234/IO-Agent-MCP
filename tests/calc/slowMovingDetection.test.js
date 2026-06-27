import { test } from "node:test";
import assert from "node:assert/strict";
import { detectSlowMoving } from "../../src/lib/calc/slowMovingDetection.js";

test("detectSlowMoving flags items past the stale threshold", () => {
  const items = [
    { id: "M1", onHandQty: 100, daysSinceLastMovement: 120 },
    { id: "M2", onHandQty: 50, daysSinceLastMovement: 10 },
  ];
  const result = detectSlowMoving(items, { staleDaysThreshold: 90 });
  assert.equal(result.find((r) => r.id === "M1").isSlowMoving, true);
  assert.equal(result.find((r) => r.id === "M2").isSlowMoving, false);
});

test("detectSlowMoving filters out items at/below minOnHandQty", () => {
  const items = [{ id: "M1", onHandQty: 0, daysSinceLastMovement: 200 }];
  const result = detectSlowMoving(items, { minOnHandQty: 0 });
  assert.equal(result.length, 0);
});

test("detectSlowMoving throws when daysSinceLastMovement missing", () => {
  const items = [{ id: "M1", onHandQty: 10 }];
  assert.throws(() => detectSlowMoving(items));
});

test("detectSlowMoving throws on empty input", () => {
  assert.throws(() => detectSlowMoving([]));
});
