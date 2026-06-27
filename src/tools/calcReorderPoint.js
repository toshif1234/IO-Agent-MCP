import { calcReorderPoint } from "../lib/calc/reorderPoint.js";

/**
 * calc_reorder_point
 * Depends on: calc_safety_stock output (or any safetyStock value) plus
 * demand/lead-time stats. Same upstream-data caveat as calc_safety_stock —
 * ultimately sourced from get_goods_movement_history, currently blocked.
 */
export const toolDefinition = {
  name: "calc_reorder_point",
  description:
    "Calculates reorder point = (avgDemandPerPeriod * avgLeadTimePeriods) + safetyStock. " +
    "DEPENDS ON: calc_safety_stock's output (or an equivalent safetyStock value) and the same " +
    "demand/lead-time inputs — ultimately sourced from get_goods_movement_history, which is " +
    "currently blocked (see that tool's file).",
  inputSchema: {
    type: "object",
    properties: {
      avgDemandPerPeriod: { type: "number" },
      avgLeadTimePeriods: { type: "number" },
      safetyStock: { type: "number" },
    },
    required: ["avgDemandPerPeriod", "avgLeadTimePeriods", "safetyStock"],
  },
};

export async function calcReorderPointTool(params) {
  return calcReorderPoint(params);
}
