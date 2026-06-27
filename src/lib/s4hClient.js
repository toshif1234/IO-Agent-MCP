import fetch from "node-fetch";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVICE_MAP_PATH = path.join(__dirname, "..", "config", "serviceMap.json");

let _serviceMapCache = null;

/**
 * Loads serviceMap.json (confirmed field/entity data from live $metadata).
 * This is the ONLY source of truth for service names, entity sets, and field
 * names — nothing in this client hardcodes a SAP field name directly.
 */
export function loadServiceMap() {
  if (_serviceMapCache) return _serviceMapCache;
  const raw = readFileSync(SERVICE_MAP_PATH, "utf-8");
  _serviceMapCache = JSON.parse(raw);
  return _serviceMapCache;
}

/**
 * Looks up a service definition by its logical key (e.g. "stockOverview").
 * Throws clearly if the service isn't in serviceMap.json — never falls back
 * to a guessed name.
 */
export function getServiceDef(logicalName) {
  const map = loadServiceMap();
  const def = map.services[logicalName];
  if (!def) {
    throw new Error(
      `No confirmed service definition for "${logicalName}" in serviceMap.json. ` +
      `Run Step 0 discovery (/IWFND/MAINT_SERVICE + $metadata) and add it before using this tool.`
    );
  }
  return def;
}

/**
 * Validates that every requested field actually exists on the confirmed
 * entity. Throws a clear, specific error (naming the missing field) instead
 * of silently sending a bad $select and getting an opaque 400 back from
 * Gateway.
 */
export function assertFieldsExist(serviceDef, fieldNames) {
  const missing = fieldNames.filter((f) => !(f in serviceDef.fields));
  if (missing.length > 0) {
    throw new Error(
      `Field(s) [${missing.join(", ")}] are not present on confirmed entity ` +
      `"${serviceDef.entitySet}" (${serviceDef.technicalServiceName}). ` +
      `Available fields: ${Object.keys(serviceDef.fields).join(", ")}. ` +
      `Do not guess a substitute field — fix the caller or update serviceMap.json ` +
      `after re-confirming against live $metadata.`
    );
  }
}

function buildBaseUrl(serviceDef) {
  const host = process.env.SAP_HOST;
  const port = process.env.SAP_PORT;
  const protocol = process.env.SAP_PROTOCOL || "http";
  const basePath = process.env.SAP_ODATA_BASE_PATH || "/sap/opu/odata/sap";
  if (!host || !port) {
    throw new Error("SAP_HOST / SAP_PORT not set. Copy .env.example to .env and fill in connection details.");
  }
  return `${protocol}://${host}:${port}${basePath}/${serviceDef.technicalServiceName}`;
}

function buildAuthHeader() {
  const user = process.env.SAP_USERNAME;
  const pass = process.env.SAP_PASSWORD;
  if (!user || !pass) {
    throw new Error("SAP_USERNAME / SAP_PASSWORD not set in environment.");
  }
  const token = Buffer.from(`${user}:${pass}`).toString("base64");
  return `Basic ${token}`;
}

/**
 * Issues an OData V2 GET against an entity set, with $select/$filter built
 * from confirmed field names only.
 *
 * @param {string} logicalName - key into serviceMap.json (e.g. "stockOverview")
 * @param {object} opts
 * @param {string[]} [opts.select] - confirmed field names to $select
 * @param {string}   [opts.filter] - a pre-built $filter string (caller is
 *        responsible for using confirmed field names; use assertFieldsExist
 *        on any fields referenced before calling)
 * @param {number}   [opts.top]
 */
export async function queryEntitySet(logicalName, opts = {}) {
  const serviceDef = getServiceDef(logicalName);
  if (opts.select) assertFieldsExist(serviceDef, opts.select);

  const baseUrl = buildBaseUrl(serviceDef);
  const url = new URL(`${baseUrl}/${serviceDef.entitySet}`);
  url.searchParams.set("$format", "json");
  if (opts.select) url.searchParams.set("$select", opts.select.join(","));
  if (opts.filter) url.searchParams.set("$filter", opts.filter);
  if (opts.top) url.searchParams.set("$top", String(opts.top));
  if (process.env.SAP_CLIENT) url.searchParams.set("sap-client", process.env.SAP_CLIENT);

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: buildAuthHeader(),
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `SAP Gateway request failed: ${res.status} ${res.statusText} for ${url.toString()}\n${body}`
    );
  }

  const json = await res.json();
  // OData V2 JSON wraps results in d.results (for collections)
  return json?.d?.results ?? json?.d ?? json;
}
