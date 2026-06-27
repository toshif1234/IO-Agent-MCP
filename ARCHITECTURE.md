# Architecture — SAP EWM Inventory Optimization MCP Server

## Overview

```
Claude (MCP client) <-> MCP Server (Node.js, this repo) <-> SAP EWM OData V2 services <-> S/4HANA EWM backend
```

**Correction vs. original spec:** the originally assumed protocol was OData **V4**. Live
`$metadata` confirms all 4 services are exposed as OData **V2** at
`/sap/opu/odata/sap/<SERVICE_NAME>/$metadata` (not the V4 `/sap/opu/odata4/.../$metadata`
pattern). `src/lib/s4hClient.js` is written for V2 conventions (classic `$filter`/`$select`
query-string syntax, `d.results` JSON envelope, etc).

## Confirmed Technical Services (Step 0 Discovery — completed 2026-06-27)

All 4 services were confirmed live against host `stela22.stellium.com:8001` by fetching
their `$metadata` directly. Full field-level detail lives in
[`src/config/serviceMap.json`](./src/config/serviceMap.json) — that file is the single
source of truth; nothing in tool code hardcodes a field name independently of it.

| Logical name | Technical service name | Entity set | Key fields | Status |
|---|---|---|---|---|
| stockOverview | `ZC_EWM_STOCK_OVERVIEW_CDS` | `ZC_EWM_STOCK_OVERVIEW` | GuidParent, GuidStock | ✅ Clean, wired |
| binUtilization | `ZC_EWM_BIN_UTILIZATION_CDS` | `ZC_EWM_BIN_UTILIZATION` | Warehouse, StorageType, StorageBin | ✅ Wired, field-naming gotcha documented |
| storageTypeCapacity | `ZC_EWM_STORAGE_CAPACITY_CDS` | `ZC_EWM_STORAGE_CAPACITY` | Warehouse, StorageType | ✅ Clean, wired |
| goodsMovementHistory | `ZC_EWM_GOODS_MOVEMENT_HIST_CDS` | `ZC_EWM_GOODS_MOVEMENT_HIST` | Warehouse, WarehouseTaskNumber, WarehouseTaskItem | 🚫 **Blocked**, see below |

## Dropped / Modified Phase 1 Tools

### 1. Stock aging tool — DROPPED entirely
The original spec proposed deriving a stock-aging tool from
`get_stock_overview`'s `LastChangedTimestamp` field. **No such field exists** on the
confirmed `ZC_EWM_STOCK_OVERVIEW_CDS` view — its only fields are GuidParent, GuidStock,
Warehouse, MaterialId, Batch, StorageType, StorageBin, Quantity, BaseUnit, StockCategory,
Owner. There is no timestamp of any kind. This tool is not built and is not present in
`src/tools/`. If aging analysis is needed, the CDS view must be extended to expose a
change-timestamp field.

### 2. `get_goods_movement_history` — BLOCKED, not wired to SAP
Two confirmed gaps block this tool from being usable, both documented in
`src/tools/goodsMovementHistory.js` and `serviceMap.json`:

1. **No date field.** `ZC_EWM_GOODS_MOVEMENT_HIST_CDS` exposes `CreatedAt`/`ConfirmedAt`
   as `Edm.Decimal` (consistent with SAP "time as seconds" representations), with **no
   accompanying date field**. The original signature
   `get_goods_movement_history(material, warehouse, date_from, date_to)` cannot be
   implemented against this view as currently exposed — there is nothing to filter
   `date_from`/`date_to` against.
2. **ORDIM_C vs ORDIM_O unconfirmed.** `$metadata` cannot reveal a CDS view's underlying
   source table — that's invisible at the OData layer. Whether this view selects from
   `ORDIM_C` (confirmed/historical warehouse tasks) or `ORDIM_O` (open/in-progress tasks)
   remains unknown pending direct inspection of the CDS view's `DEFINE VIEW` source
   (SE11 / ADT).

Until both are resolved, `get_goods_movement_history` is registered as an MCP tool (so
its description is discoverable) but its handler always throws a clear error rather than
returning unverified data.

### Downstream impact (blast radius)
Every Phase 2 calculation tool that conceptually depends on movement/demand history is
affected:
- `abc_xyz_classify` — XYZ classification needs a demand series; not sourceable from SAP yet.
- `calc_safety_stock` / `calc_reorder_point` — demand/lead-time stats not sourceable from SAP yet.
- `detect_slow_moving_stock` — on-hand quantity IS live-wired via `get_stock_overview`, but
  `daysSinceLastMovement` must be supplied by the caller; no automatic source exists.
- `forecast_demand` — historical demand series not sourceable from SAP yet.

All four calc tools work standalone today given direct numeric/array inputs — they do not
themselves call SAP — but the convenience of deriving their inputs automatically from
`get_goods_movement_history` is blocked until the two gaps above are resolved.

## Field-Naming Gotcha — `binUtilization`

`IsBlockedForOutbound`'s own SAP `quickinfo` text is "Block Indicator: For **Putaways**"
(an inbound operation), and `IsBlockedForInbound`'s quickinfo is "Block Indicator: For
**Stock Removals**" (an outbound operation) — the field names appear swapped relative to
their documented meaning. `src/tools/binUtilization.js` returns both the raw SAP fields
*and* semantically-named aliases (`isPutawayBlocked`, `isStockRemovalBlocked`) so callers
don't have to carry this gotcha in their head.

## Order of Work (as executed)

1. ✅ Discovery (Step 0) — all 4 services confirmed via live `$metadata`
2. ✅ `s4hClient.js` + `serviceMap.json` loader
3. ✅ `calc/` functions + unit tests (29 passing, no SAP connectivity required)
4. ✅ Tool wrappers — 3 of 4 Phase 1 tools wired to confirmed fields; `goodsMovementHistory`
   intentionally stubbed/blocked
5. ⏳ Integration test against the real dev system — **not yet run**; requires
   `SAP_USERNAME`/`SAP_PASSWORD` in `.env` and resolution of the two blockers above for
   full coverage (the 3 clean tools can be integration-tested independently)

## Next Steps to Unblock

1. Pull the `DEFINE VIEW` source for `ZC_EWM_GOODS_MOVEMENT_HIST` (SE11 or ADT) to confirm
   `ORDIM_C` vs `ORDIM_O`.
2. Decide how to get a usable date: either extend the CDS view to expose a date field
   alongside `CreatedAt`/`ConfirmedAt`, or drop `date_from`/`date_to` from the tool
   signature and document the limitation.
3. Once resolved, update `serviceMap.json`'s `knownGaps` entries and un-stub
   `src/tools/goodsMovementHistory.js`.
4. Run integration tests against the real dev system (`SAP_USERNAME`/`SAP_PASSWORD` in
   `.env`, copied from `.env.example`).
