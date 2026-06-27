import { queryEntitySet, getServiceDef, assertFieldsExist } from "../lib/s4hClient.js";

/**
 * get_storage_type_capacity(warehouse)
 *
 * Depends on: confirmed service "storageTypeCapacity" (ZC_EWM_STORAGE_CAPACITY_CDS).
 * No known gaps — all fields confirmed clean against live $metadata.
 */
export const toolDefinition = {
  name: "get_storage_type_capacity",
  description:
    "Returns per-storage-type capacity utilization (bins, max/free capacity, volume, weight) " +
    "for a warehouse, from the confirmed ZC_EWM_STORAGE_CAPACITY_CDS view.",
  inputSchema: {
    type: "object",
    properties: {
      warehouse: { type: "string", description: "EWM Warehouse Number (required)." },
      top: { type: "number" },
    },
    required: ["warehouse"],
  },
};

export async function getStorageTypeCapacity({ warehouse, top } = {}) {
  if (!warehouse) {
    throw new Error("get_storage_type_capacity: 'warehouse' is required.");
  }

  const serviceDef = getServiceDef("storageTypeCapacity");
  const select = Object.keys(serviceDef.fields);
  assertFieldsExist(serviceDef, select);

  return queryEntitySet("storageTypeCapacity", {
    select,
    filter: `Warehouse eq '${warehouse}'`,
    top,
  });
}
