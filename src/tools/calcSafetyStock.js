import { calcSafetyStock } from "../lib/calc/safetyStock.js";

/**
 * calc_safety_stock
 * Depends on: caller-supplied demand/lead-time stats. In a fully wired
 * system, avgDemandPerPeriod/demandStdDev would be derived from
 * get_goods_movement_history (currently BLOCKED — see that file). This
 * tool works standalone given direct inputs; it does not call SAP itself.
 */
export const toolDefinition = {
  name: "calc_safety_stock",
  description:
    "Calculates safety stock via the Z-score method (service-level driven). DEPENDS ON: " +
    "demand/lead-time statistics which would normally come from get_goods_movement_history " +
    "(currently blocked) — for now, pass these values directly.",
  inputSchema: {
    type: "object",
    properties: {
      avgDemandPerPeriod: { type: "number" },
      demandStdDev: { type: "number" },
      avgLeadTimePeriods: { type: "number" },
      leadTimeStdDev: { type: "number" },
      serviceLevel: { type: "number" },
      z: { type: "number" },
    },
    required: ["avgDemandPerPeriod", "demandStdDev", "avgLeadTimePeriods"],
  },
};

export async function calcSafetyStockTool(params) {
  return calcSafetyStock(params);
}
