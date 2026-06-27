/**
 * ABC/XYZ classification.
 * ABC = Pareto classification by cumulative value contribution (usually
 *       annual consumption value). XYZ = coefficient-of-variation based
 *       demand-stability classification.
 *
 * Depends on (Phase 1 fields): stockOverview.Quantity (for current value
 * proxy if no separate value field is supplied) and a per-material demand
 * history series supplied by the caller (typically derived from
 * goodsMovementHistory once that tool's date-field gap is resolved).
 */

/**
 * @param {Array<{ id: string, value: number }>} items - value = annual
 *   consumption value (qty * price) or any monotonic value proxy.
 * @returns {Array<{ id: string, value: number, cumulativePct: number, class: 'A'|'B'|'C' }>}
 */
export function classifyABC(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("classifyABC requires a non-empty array of { id, value } items.");
  }
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, i) => sum + i.value, 0);
  if (total <= 0) {
    throw new Error("classifyABC: total value must be > 0.");
  }

  let cumulative = 0;
  return sorted.map((item) => {
    cumulative += item.value;
    const cumulativePct = cumulative / total;
    let cls;
    if (cumulativePct <= 0.8) cls = "A";
    else if (cumulativePct <= 0.95) cls = "B";
    else cls = "C";
    return { id: item.id, value: item.value, cumulativePct, class: cls };
  });
}

/**
 * @param {Array<{ id: string, demandSeries: number[] }>} items - historical
 *   period demand quantities per material (e.g. weekly/monthly buckets).
 * @returns {Array<{ id: string, mean: number, stdDev: number, cov: number, class: 'X'|'Y'|'Z' }>}
 */
export function classifyXYZ(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("classifyXYZ requires a non-empty array of { id, demandSeries } items.");
  }
  return items.map(({ id, demandSeries }) => {
    if (!Array.isArray(demandSeries) || demandSeries.length < 2) {
      throw new Error(`classifyXYZ: item "${id}" needs at least 2 demand periods.`);
    }
    const n = demandSeries.length;
    const mean = demandSeries.reduce((a, b) => a + b, 0) / n;
    const variance =
      demandSeries.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;
    const stdDev = Math.sqrt(variance);
    const cov = mean === 0 ? Infinity : stdDev / mean;

    let cls;
    if (cov <= 0.5) cls = "X";
    else if (cov <= 1.0) cls = "Y";
    else cls = "Z";

    return { id, mean, stdDev, cov, class: cls };
  });
}

/**
 * Convenience combinator producing the classic 9-cell ABC/XYZ matrix label
 * (e.g. "AX", "BZ").
 */
export function combineABCXYZ(abcResults, xyzResults) {
  const xyzById = new Map(xyzResults.map((r) => [r.id, r]));
  return abcResults.map((abc) => {
    const xyz = xyzById.get(abc.id);
    if (!xyz) {
      throw new Error(`combineABCXYZ: no XYZ result found for id "${abc.id}".`);
    }
    return {
      id: abc.id,
      abcClass: abc.class,
      xyzClass: xyz.class,
      combined: `${abc.class}${xyz.class}`,
      value: abc.value,
      cov: xyz.cov,
    };
  });
}
