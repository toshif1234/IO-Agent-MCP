/**
 * Reorder point (ROP):
 *   ROP = (avgDemandPerPeriod * avgLeadTimePeriods) + safetyStock
 *
 * Depends on: calc/safetyStock.js output (or a directly supplied safetyStock
 * value), plus demand/lead-time inputs sourced from
 * goodsMovementHistory (once its date-filtering gap is resolved) and/or
 * stockOverview for current on-hand comparison.
 */

/**
 * @param {object} params
 * @param {number} params.avgDemandPerPeriod
 * @param {number} params.avgLeadTimePeriods
 * @param {number} params.safetyStock - precomputed safety stock (see safetyStock.js)
 * @returns {{ reorderPoint: number, leadTimeDemand: number, safetyStock: number }}
 */
export function calcReorderPoint({ avgDemandPerPeriod, avgLeadTimePeriods, safetyStock }) {
  if (avgDemandPerPeriod == null || avgLeadTimePeriods == null || safetyStock == null) {
    throw new Error("calcReorderPoint requires avgDemandPerPeriod, avgLeadTimePeriods, and safetyStock.");
  }
  if (avgDemandPerPeriod < 0 || avgLeadTimePeriods < 0 || safetyStock < 0) {
    throw new Error("calcReorderPoint: inputs must be non-negative.");
  }

  const leadTimeDemand = avgDemandPerPeriod * avgLeadTimePeriods;
  const reorderPoint = leadTimeDemand + safetyStock;

  return { reorderPoint, leadTimeDemand, safetyStock };
}
