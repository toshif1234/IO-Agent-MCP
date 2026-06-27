import { queryEntitySet, getServiceDef, assertFieldsExist } from "../lib/s4hClient.js";

/**
 * get_bin_utilization(warehouse, storage_type?)
 *
 * Depends on: confirmed service "binUtilization" (ZC_EWM_BIN_UTILIZATION_CDS).
 *
 * IMPORTANT FIELD-SEMANTICS NOTE (see serviceMap.json knownGaps):
 * IsBlockedForOutbound's own quickinfo is "Block Indicator: For Putaways" (an
 * INBOUND operation) and IsBlockedForInbound's quickinfo is "Block Indicator:
 * For Stock Removals" (an OUTBOUND operation) — the field names appear
 * swapped relative to their documented meaning. This wrapper exposes both
 * the raw field and an explicit semantic alias so callers don't have to
 * carry that gotcha in their head.
 */
export const toolDefinition = {
  name: "get_bin_utilization",
  description:
    "Returns EWM bin-level utilization (block flags, distinct material count, empty flag) " +
    "from the confirmed ZC_EWM_BIN_UTILIZATION_CDS view. NOTE: the raw field " +
    "IsBlockedForOutbound actually blocks PUTAWAYS (inbound) per its own SAP quickinfo, and " +
    "IsBlockedForInbound actually blocks STOCK REMOVALS (outbound). This tool returns both " +
    "the raw fields and semantically-named aliases (isPutawayBlocked / isStockRemovalBlocked) " +
    "to avoid that ambiguity.",
  inputSchema: {
    type: "object",
    properties: {
      warehouse: { type: "string", description: "EWM Warehouse Number (required)." },
      storage_type: { type: "string", description: "Optional Storage Type filter." },
      top: { type: "number" },
    },
    required: ["warehouse"],
  },
};

export async function getBinUtilization({ warehouse, storage_type, top } = {}) {
  if (!warehouse) {
    throw new Error("get_bin_utilization: 'warehouse' is required.");
  }

  const serviceDef = getServiceDef("binUtilization");
  const select = Object.keys(serviceDef.fields);
  assertFieldsExist(serviceDef, select);

  const filters = [`Warehouse eq '${warehouse}'`];
  if (storage_type) filters.push(`StorageType eq '${storage_type}'`);

  const rows = await queryEntitySet("binUtilization", {
    select,
    filter: filters.join(" and "),
    top,
  });

  // Add semantic aliases per the field-naming gotcha documented above —
  // without altering or hiding the original raw fields.
  return rows.map((row) => ({
    ...row,
    isPutawayBlocked: row.IsBlockedForOutbound,
    isStockRemovalBlocked: row.IsBlockedForInbound,
  }));
}
