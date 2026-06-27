import { test } from "node:test";
import assert from "node:assert/strict";
import { calcSafetyStock, Z_SCORE_BY_SERVICE_LEVEL } from "../../src/lib/calc/safetyStock.js";

test("calcSafetyStock uses demand-only formula when leadTimeStdDev is 0", () => {
  const result = calcSafetyStock({
    avgDemandPerPeriod: 50,
    demandStdDev: 10,
    avgLeadTimePeriods: 4,
  });
  const expected = Z_SCORE_BY_SERVICE_LEVEL[0.95] * 10 * Math.sqrt(4);
  assert.ok(Math.abs(result.safetyStock - expected) < 1e-9);
  assert.equal(result.method, "demand-variability-only");
});

test("calcSafetyStock uses combined formula when leadTimeStdDev > 0", () => {
  const result = calcSafetyStock({
    avgDemandPerPeriod: 50,
    demandStdDev: 10,
    avgLeadTimePeriods: 4,
    leadTimeStdDev: 1,
  });
  assert.equal(result.method, "combined-demand-and-leadtime-variability");
  assert.ok(result.safetyStock > 0);
});

test("calcSafetyStock respects explicit z over serviceLevel", () => {
  const result = calcSafetyStock({
    avgDemandPerPeriod: 10,
    demandStdDev: 2,
    avgLeadTimePeriods: 2,
    z: 1.0,
  });
  assert.equal(result.zUsed, 1.0);
});

test("calcSafetyStock throws on missing required params", () => {
  assert.throws(() => calcSafetyStock({ avgDemandPerPeriod: 10 }));
});

test("calcSafetyStock throws on negative stdDev", () => {
  assert.throws(() =>
    calcSafetyStock({ avgDemandPerPeriod: 10, demandStdDev: -1, avgLeadTimePeriods: 2 })
  );
});

test("calcSafetyStock throws on unsupported serviceLevel without explicit z", () => {
  assert.throws(() =>
    calcSafetyStock({ avgDemandPerPeriod: 10, demandStdDev: 2, avgLeadTimePeriods: 2, serviceLevel: 0.77 })
  );
});
