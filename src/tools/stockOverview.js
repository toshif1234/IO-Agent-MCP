import { queryEntitySet, getServiceDef, assertFieldsExist } from "../lib/s4hClient.js";

/**
 * get_stock_overview(material?, plant?, storage_location?, warehouse?)
 *
 * Depends on: confirmed service "stockOverview" (ZC_EWM_STOCK_OVERVIEW_CDS).
 * NOTE: this entity has NO timestamp/date field of any kind. Any caller
 * expecting an "age" or "last moved" figure from this tool will not get
 * one — that capability does not exist on the activated CDS view. See
 * serviceMap.json -> services.stockOverview.knownGaps.
 *
 * NOTE: this view has no "plant" or "storage_location" field — it exposes
 * Warehouse/StorageType/StorageBin (EWM warehouse-management dimensions),
 * not ERP plant/storage-location (MM-IM dimensions). If the caller passes
 * plant or storage_location, we throw clearly rather than silently ignoring
 * the filter or guessing a mapping.
 */
export const toolDefinition = {
  name: "get_stock_overview",
  description:
    "Returns EWM stock overview records (warehouse/storage type/bin/quantity/batch/owner) " +
    "from the confirmed ZC_EWM_STOCK_OVERVIEW_CDS view. Does NOT support filtering by ERP " +
    "plant or storage_location (those fields don't exist on this EWM-level view) and does " +
    "NOT return any age/last-movement timestamp (none exists on this entity).",
  inputSchema: {
    type: "object",
    properties: {
      material: { type: "string", description: "Material/Product GUID (maps to MaterialId)." },
      warehouse: { type: "string", description: "EWM Warehouse Number (maps to Warehouse)." },
      plant: { type: "string", description: "NOT SUPPORTED — no plant field on this view. Passing this will raise an error." },
      storage_location: { type: "string", description: "NOT SUPPORTED — no storage_location field on this view. Passing this will raise an error." },
      top: { type: "number", description: "Max records to return." },
    },
  },
};

export async function getStockOverview({ material, warehouse, plant, storage_location, top } = {}) {
  if (plant != null || storage_location != null) {
    throw new Error(
      "get_stock_overview: 'plant' and 'storage_location' are not available on the confirmed " +
      "ZC_EWM_STOCK_OVERVIEW_CDS view (it exposes EWM Warehouse/StorageType/StorageBin only, " +
      "not ERP plant/storage location). Remove these params or use warehouse instead."
    );
  }

  const serviceDef = getServiceDef("stockOverview");
  const select = Object.keys(serviceDef.fields);
  assertFieldsExist(serviceDef, select);

  const filters = [];
  if (material) filters.push(`MaterialId eq guid'${material}'`);
  if (warehouse) filters.push(`Warehouse eq '${warehouse}'`);

  return queryEntitySet("stockOverview", {
    select,
    filter: filters.length ? filters.join(" and ") : undefined,
    top,
  });
}
