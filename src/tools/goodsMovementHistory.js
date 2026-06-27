import { getServiceDef } from "../lib/s4hClient.js";

/**
 * get_goods_movement_history(material, warehouse, date_from, date_to)
 *
 * STATUS: BLOCKED — do not wire this up for real queries yet.
 *
 * Two unresolved gaps from Step 0 discovery (see serviceMap.json ->
 * services.goodsMovementHistory.knownGaps for full detail):
 *
 *  1. NO DATE FIELD: ZC_EWM_GOODS_MOVEMENT_HIST_CDS exposes CreatedAt /
 *     ConfirmedAt as Edm.Decimal (time-only, e.g. seconds-since-midnight),
 *     with no accompanying date field. date_from/date_to as specified in
 *     the original tool signature cannot be implemented against this view
 *     as currently exposed.
 *
 *  2. ORDIM_C vs ORDIM_O UNCONFIRMED: $metadata cannot reveal which table
 *     backs this CDS view. Until the DEFINE VIEW source is inspected
 *     directly (SE11 / ADT), we don't know if this returns confirmed
 *     history or open/in-progress tasks — the tool's very name/semantics
 *     are unconfirmed.
 *
 * This function intentionally throws instead of returning data, so that no
 * caller (calc functions, other tools, or a human) can silently treat its
 * output as trustworthy "history" data until both gaps are resolved.
 */
export const toolDefinition = {
  name: "get_goods_movement_history",
  description:
    "BLOCKED. ZC_EWM_GOODS_MOVEMENT_HIST_CDS has no date field to support date_from/date_to " +
    "filtering, and it is unconfirmed whether the view reads ORDIM_C (confirmed history) or " +
    "ORDIM_O (open/in-progress tasks). Calling this tool currently raises an error explaining " +
    "the gap rather than returning data.",
  inputSchema: {
    type: "object",
    properties: {
      material: { type: "string" },
      warehouse: { type: "string" },
      date_from: { type: "string" },
      date_to: { type: "string" },
    },
    required: ["material", "warehouse", "date_from", "date_to"],
  },
};

export async function getGoodsMovementHistory(/* { material, warehouse, date_from, date_to } */) {
  // Touch the service def so this still fails loudly (and usefully) even if
  // serviceMap.json itself goes missing/stale — but the real blockers below
  // are deliberately checked before any SAP call is attempted.
  getServiceDef("goodsMovementHistory");

  throw new Error(
    "get_goods_movement_history is blocked pending two confirmations:\n" +
    "  1) ZC_EWM_GOODS_MOVEMENT_HIST_CDS has no date field — date_from/date_to filtering is " +
    "not implementable against the view as currently exposed. Either add a date field to the " +
    "CDS view, or this tool's signature must drop date filtering.\n" +
    "  2) It is unconfirmed whether this view reads ORDIM_C (confirmed/historical) or ORDIM_O " +
    "(open/in-progress) — check the CDS view's DEFINE VIEW source (SE11/ADT) and update " +
    "serviceMap.json's knownGaps once resolved.\n" +
    "See src/config/serviceMap.json -> services.goodsMovementHistory.knownGaps for full detail."
  );
}
