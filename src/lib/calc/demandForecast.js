/**
 * Demand forecasting. Provides two interchangeable methods:
 *  - Simple Moving Average (SMA)
 *  - Single Exponential Smoothing (SES)
 *
 * Depends on a historical demand series per material — see the same
 * provenance caveat as slowMovingDetection.js: until the
 * goodsMovementHistory date-field gap is resolved, this series must be
 * supplied by the caller from another source.
 */

/**
 * @param {number[]} demandSeries - chronological demand per period (oldest first)
 * @param {number} [windowSize=3]
 * @returns {{ forecast: number, method: string, windowSize: number }}
 */
export function forecastSMA(demandSeries, windowSize = 3) {
  if (!Array.isArray(demandSeries) || demandSeries.length === 0) {
    throw new Error("forecastSMA requires a non-empty demandSeries array.");
  }
  if (windowSize < 1) {
    throw new Error("forecastSMA: windowSize must be >= 1.");
  }
  const window = demandSeries.slice(-windowSize);
  const forecast = window.reduce((a, b) => a + b, 0) / window.length;
  return { forecast, method: "simple-moving-average", windowSize: window.length };
}

/**
 * @param {number[]} demandSeries - chronological demand per period (oldest first)
 * @param {number} [alpha=0.3] - smoothing factor, 0 < alpha <= 1
 * @returns {{ forecast: number, method: string, alpha: number }}
 */
export function forecastSES(demandSeries, alpha = 0.3) {
  if (!Array.isArray(demandSeries) || demandSeries.length === 0) {
    throw new Error("forecastSES requires a non-empty demandSeries array.");
  }
  if (alpha <= 0 || alpha > 1) {
    throw new Error("forecastSES: alpha must be in (0, 1].");
  }

  let smoothed = demandSeries[0];
  for (let i = 1; i < demandSeries.length; i++) {
    smoothed = alpha * demandSeries[i] + (1 - alpha) * smoothed;
  }

  return { forecast: smoothed, method: "single-exponential-smoothing", alpha };
}

/**
 * Convenience wrapper that picks a method by name.
 * @param {number[]} demandSeries
 * @param {{ method?: 'sma'|'ses', windowSize?: number, alpha?: number }} [options]
 */
export function forecastDemand(demandSeries, options = {}) {
  const { method = "sma", windowSize = 3, alpha = 0.3 } = options;
  if (method === "sma") return forecastSMA(demandSeries, windowSize);
  if (method === "ses") return forecastSES(demandSeries, alpha);
  throw new Error(`forecastDemand: unknown method "${method}". Use "sma" or "ses".`);
}
