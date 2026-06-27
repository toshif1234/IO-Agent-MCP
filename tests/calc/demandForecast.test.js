import { test } from "node:test";
import assert from "node:assert/strict";
import { forecastSMA, forecastSES, forecastDemand } from "../../src/lib/calc/demandForecast.js";

test("forecastSMA averages the last windowSize periods", () => {
  const result = forecastSMA([10, 20, 30, 40, 50], 3);
  assert.equal(result.forecast, 40); // (30+40+50)/3
});

test("forecastSMA uses full series if windowSize exceeds length", () => {
  const result = forecastSMA([10, 20], 5);
  assert.equal(result.forecast, 15);
});

test("forecastSMA throws on empty series", () => {
  assert.throws(() => forecastSMA([]));
});

test("forecastSES smooths toward more recent values with higher alpha", () => {
  const lowAlpha = forecastSES([10, 100], 0.1).forecast;
  const highAlpha = forecastSES([10, 100], 0.9).forecast;
  assert.ok(highAlpha > lowAlpha);
});

test("forecastSES throws on invalid alpha", () => {
  assert.throws(() => forecastSES([1, 2, 3], 0));
  assert.throws(() => forecastSES([1, 2, 3], 1.5));
});

test("forecastDemand dispatches to sma and ses correctly", () => {
  const sma = forecastDemand([1, 2, 3], { method: "sma", windowSize: 2 });
  const ses = forecastDemand([1, 2, 3], { method: "ses", alpha: 0.5 });
  assert.equal(sma.method, "simple-moving-average");
  assert.equal(ses.method, "single-exponential-smoothing");
});

test("forecastDemand throws on unknown method", () => {
  assert.throws(() => forecastDemand([1, 2, 3], { method: "bogus" }));
});
