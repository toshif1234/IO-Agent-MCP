import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyABC, classifyXYZ, combineABCXYZ } from "../../src/lib/calc/abcXyzClassification.js";

test("classifyABC assigns A to top cumulative-80% contributors", () => {
  const items = [
    { id: "M1", value: 800 },
    { id: "M2", value: 150 },
    { id: "M3", value: 50 },
  ];
  const result = classifyABC(items);
  assert.equal(result.find((r) => r.id === "M1").class, "A");
});

test("classifyABC throws on empty input", () => {
  assert.throws(() => classifyABC([]));
});

test("classifyABC throws when total value is zero", () => {
  assert.throws(() => classifyABC([{ id: "M1", value: 0 }]));
});

test("classifyXYZ assigns X to low-variability demand", () => {
  const items = [{ id: "M1", demandSeries: [100, 102, 98, 101, 99] }];
  const result = classifyXYZ(items);
  assert.equal(result[0].class, "X");
});

test("classifyXYZ assigns Z to high-variability demand", () => {
  const items = [{ id: "M2", demandSeries: [10, 200, 5, 300, 1] }];
  const result = classifyXYZ(items);
  assert.equal(result[0].class, "Z");
});

test("classifyXYZ throws with fewer than 2 periods", () => {
  assert.throws(() => classifyXYZ([{ id: "M1", demandSeries: [5] }]));
});

test("combineABCXYZ merges matrix correctly", () => {
  const abc = classifyABC([
    { id: "M1", value: 800 },
    { id: "M2", value: 200 },
  ]);
  const xyz = classifyXYZ([
    { id: "M1", demandSeries: [10, 11, 9] },
    { id: "M2", demandSeries: [10, 11, 9] },
  ]);
  const combined = combineABCXYZ(abc, xyz);
  assert.equal(combined.find((c) => c.id === "M1").combined, "AX");
});

test("combineABCXYZ throws if XYZ result missing for an ABC id", () => {
  const abc = classifyABC([
    { id: "M1", value: 1000 },
    { id: "M2", value: 100 },
  ]);
  assert.throws(() => combineABCXYZ(abc, []));
});
