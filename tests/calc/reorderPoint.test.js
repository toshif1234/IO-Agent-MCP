import { test } from "node:test";
import assert from "node:assert/strict";
import { calcReorderPoint } from "../../src/lib/calc/reorderPoint.js";

test("calcReorderPoint computes lead-time demand plus safety stock", () => {
  const result = calcReorderPoint({
    avgDemandPerPeriod: 20,
    avgLeadTimePeriods: 5,
    safetyStock: 15,
  });
  assert.equal(result.leadTimeDemand, 100);
  assert.equal(result.reorderPoint, 115);
});

test("calcReorderPoint handles zero safety stock", () => {
  const result = calcReorderPoint({ avgDemandPerPeriod: 10, avgLeadTimePeriods: 2, safetyStock: 0 });
  assert.equal(result.reorderPoint, 20);
});

test("calcReorderPoint throws on missing params", () => {
  assert.throws(() => calcReorderPoint({ avgDemandPerPeriod: 10 }));
});

test("calcReorderPoint throws on negative inputs", () => {
  assert.throws(() => calcReorderPoint({ avgDemandPerPeriod: -1, avgLeadTimePeriods: 2, safetyStock: 0 }));
});
