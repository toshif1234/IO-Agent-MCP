import { classifyABC, classifyXYZ, combineABCXYZ } from "../lib/calc/abcXyzClassification.js";

/**
 * abc_xyz_classify
 *
 * Depends on: caller-supplied per-material value (for ABC) and demand series
 * (for XYZ). In a fully wired system these would be derived from
 * get_stock_overview (value proxy) and get_goods_movement_history (demand
 * series) — but goodsMovementHistory.js is currently BLOCKED (see that
 * file's header), so this tool cannot source demand series from SAP yet.
 * Callers must supply items/demandSeries directly until that's resolved.
 */
export const toolDefinition = {
  name: "abc_xyz_classify",
  description:
    "Classifies materials by ABC (value/Pareto) and XYZ (demand variability) and returns the " +
    "combined 9-cell matrix label (e.g. 'AX'). DEPENDS ON: caller-supplied { id, value } items " +
    "for ABC and { id, demandSeries } items for XYZ — demand series cannot currently be sourced " +
    "automatically from get_goods_movement_history, which is blocked pending CDS-view " +
    "confirmation (see goodsMovementHistory.js).",
  inputSchema: {
    type: "object",
    properties: {
      valueItems: {
        type: "array",
        items: {
          type: "object",
          properties: { id: { type: "string" }, value: { type: "number" } },
          required: ["id", "value"],
        },
      },
      demandItems: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            demandSeries: { type: "array", items: { type: "number" } },
          },
          required: ["id", "demandSeries"],
        },
      },
    },
    required: ["valueItems", "demandItems"],
  },
};

export async function abcXyzClassify({ valueItems, demandItems } = {}) {
  if (!valueItems || !demandItems) {
    throw new Error("abc_xyz_classify requires both valueItems and demandItems.");
  }
  const abc = classifyABC(valueItems);
  const xyz = classifyXYZ(demandItems);
  return combineABCXYZ(abc, xyz);
}
