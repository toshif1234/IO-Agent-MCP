import { forecastDemand } from "../lib/calc/demandForecast.js";

/**
 * forecast_demand
 * Depends on: caller-supplied historical demand series. Would normally be
 * derived from get_goods_movement_history — currently BLOCKED. Standalone
 * given direct input; no SAP call made here.
 */
export const toolDefinition = {
  name: "forecast_demand",
  description:
    "Forecasts next-period demand via simple moving average (sma) or single exponential " +
    "smoothing (ses). DEPENDS ON: a historical demand series which would normally come from " +
    "get_goods_movement_history (currently blocked) — pass demandSeries directly for now.",
  inputSchema: {
    type: "object",
    properties: {
      demandSeries: { type: "array", items: { type: "number" } },
      method: { type: "string", enum: ["sma", "ses"] },
      windowSize: { type: "number" },
      alpha: { type: "number" },
    },
    required: ["demandSeries"],
  },
};

export async function forecastDemandTool({ demandSeries, method, windowSize, alpha } = {}) {
  return forecastDemand(demandSeries, { method, windowSize, alpha });
}
