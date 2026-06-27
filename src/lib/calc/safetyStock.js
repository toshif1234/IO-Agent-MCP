/**
 * Safety stock via the standard Z-score method:
 *   SS = Z * sqrt( (avgLeadTime * demandStdDev^2) + (avgDemand^2 * leadTimeStdDev^2) )
 * This combined form accounts for variability in BOTH demand and lead time.
 * If leadTimeStdDev is omitted/0, it collapses to the simpler:
 *   SS = Z * demandStdDev * sqrt(avgLeadTime)
 *
 * Z-scores for common service levels are provided as a lookup; callers may
 * also pass a custom z directly.
 */

export const Z_SCORE_BY_SERVICE_LEVEL = {
  0.90: 1.2816,
  0.95: 1.6449,
  0.975: 1.9600,
  0.98: 2.0537,
  0.99: 2.3263,
  0.995: 2.5758,
  0.999: 3.0902,
};

/**
 * @param {object} params
 * @param {number} params.avgDemandPerPeriod - mean demand per period (e.g. per day)
 * @param {number} params.demandStdDev - standard deviation of demand per period
 * @param {number} params.avgLeadTimePeriods - mean lead time, in the same period unit
 * @param {number} [params.leadTimeStdDev] - std dev of lead time, same unit (default 0)
 * @param {number} [params.serviceLevel] - e.g. 0.95 (default 0.95). Mutually exclusive with z.
 * @param {number} [params.z] - explicit z-score, overrides serviceLevel if provided
 * @returns {{ safetyStock: number, zUsed: number, method: string }}
 */
export function calcSafetyStock({
  avgDemandPerPeriod,
  demandStdDev,
  avgLeadTimePeriods,
  leadTimeStdDev = 0,
  serviceLevel = 0.95,
  z,
}) {
  if (avgDemandPerPeriod == null || demandStdDev == null || avgLeadTimePeriods == null) {
    throw new Error("calcSafetyStock requires avgDemandPerPeriod, demandStdDev, and avgLeadTimePeriods.");
  }
  if (demandStdDev < 0 || avgLeadTimePeriods < 0 || leadTimeStdDev < 0) {
    throw new Error("calcSafetyStock: standard deviations and lead time must be non-negative.");
  }

  const zUsed = z ?? Z_SCORE_BY_SERVICE_LEVEL[serviceLevel];
  if (zUsed == null) {
    throw new Error(
      `calcSafetyStock: no z-score available for serviceLevel=${serviceLevel}. ` +
      `Pass an explicit z, or use one of: ${Object.keys(Z_SCORE_BY_SERVICE_LEVEL).join(", ")}.`
    );
  }

  let method;
  let safetyStock;
  if (leadTimeStdDev > 0) {
    method = "combined-demand-and-leadtime-variability";
    const demandVarianceTerm = avgLeadTimePeriods * demandStdDev ** 2;
    const leadTimeVarianceTerm = avgDemandPerPeriod ** 2 * leadTimeStdDev ** 2;
    safetyStock = zUsed * Math.sqrt(demandVarianceTerm + leadTimeVarianceTerm);
  } else {
    method = "demand-variability-only";
    safetyStock = zUsed * demandStdDev * Math.sqrt(avgLeadTimePeriods);
  }

  return { safetyStock, zUsed, method };
}
