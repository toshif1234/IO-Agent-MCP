import { detectSlowMoving } from "../lib/calc/slowMovingDetection.js";
import { getStockOverview } from "./stockOverview.js";

/**
 * detect_slow_moving_stock
 *
 * Depends on:
 *  - get_stock_overview (Phase 1) for current onHandQty per material — this
 *    part IS wired and works today.
 *  - daysSinceLastMovement, which would normally come from
 *    get_goods_movement_history — currently BLOCKED (no date field exists
 *    on that view at all). Callers MUST supply daysSinceLastMovement
 *    themselves per material until that gap is resolved; this tool does
 *    not fabricate a fallback value.
 */
export const toolDefinition = {
  name: "detect_slow_moving_stock",
  description:
    "Flags slow-moving/dead stock by on-hand quantity vs. days-since-last-movement. " +
    "Pulls on-hand quantities live from get_stock_overview for the given warehouse. " +
    "DEPENDS ON: caller-supplied daysSinceLastMovement per material — this CANNOT currently " +
    "be derived from get_goods_movement_history (blocked, no date field on that CDS view). " +
    "Pass a movementAgeByMaterial map keyed by MaterialId.",
  inputSchema: {
    type: "object",
    properties: {
      warehouse: { type: "string", description: "Required — used to pull current stock via get_stock_overview." },
      movementAgeByMaterial: {
        type: "object",
        description: "Map of MaterialId -> daysSinceLastMovement (required, no automatic source yet).",
      },
      staleDaysThreshold: { type: "number" },
      minOnHandQty: { type: "number" },
    },
    required: ["warehouse", "movementAgeByMaterial"],
  },
};

export async function detectSlowMovingTool({ warehouse, movementAgeByMaterial, staleDaysThreshold, minOnHandQty } = {}) {
  if (!warehouse) throw new Error("detect_slow_moving_stock: 'warehouse' is required.");
  if (!movementAgeByMaterial) {
    throw new Error(
      "detect_slow_moving_stock: 'movementAgeByMaterial' is required — it cannot be derived " +
      "automatically yet (get_goods_movement_history is blocked, no date field on that view)."
    );
  }

  const stockRows = await getStockOverview({ warehouse });

  // Aggregate on-hand quantity per material (a material may span multiple bins/batches).
  const onHandByMaterial = new Map();
  for (const row of stockRows) {
    const key = row.MaterialId;
    onHandByMaterial.set(key, (onHandByMaterial.get(key) ?? 0) + Number(row.Quantity ?? 0));
  }

  const items = [...onHandByMaterial.entries()].map(([id, onHandQty]) => {
    const daysSinceLastMovement = movementAgeByMaterial[id];
    if (daysSinceLastMovement == null) {
      throw new Error(
        `detect_slow_moving_stock: no daysSinceLastMovement supplied for material "${id}" ` +
        `(present in current stock for warehouse ${warehouse}). Add it to movementAgeByMaterial.`
      );
    }
    return { id, onHandQty, daysSinceLastMovement };
  });

  return detectSlowMoving(items, { staleDaysThreshold, minOnHandQty });
}
