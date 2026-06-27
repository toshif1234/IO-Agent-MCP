import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { toolDefinition as stockOverviewDef, getStockOverview } from "./tools/stockOverview.js";
import { toolDefinition as binUtilDef, getBinUtilization } from "./tools/binUtilization.js";
import { toolDefinition as capacityDef, getStorageTypeCapacity } from "./tools/storageTypeCapacity.js";
import { toolDefinition as movementHistDef, getGoodsMovementHistory } from "./tools/goodsMovementHistory.js";
import { toolDefinition as abcXyzDef, abcXyzClassify } from "./tools/abcXyzClassify.js";
import { toolDefinition as safetyStockDef, calcSafetyStockTool } from "./tools/calcSafetyStock.js";
import { toolDefinition as reorderPointDef, calcReorderPointTool } from "./tools/calcReorderPoint.js";
import { toolDefinition as slowMovingDef, detectSlowMovingTool } from "./tools/detectSlowMoving.js";
import { toolDefinition as forecastDef, forecastDemandTool } from "./tools/forecastDemand.js";

const TOOLS = [
  { def: stockOverviewDef, handler: getStockOverview },
  { def: binUtilDef, handler: getBinUtilization },
  { def: capacityDef, handler: getStorageTypeCapacity },
  { def: movementHistDef, handler: getGoodsMovementHistory }, // BLOCKED — see tools/goodsMovementHistory.js
  { def: abcXyzDef, handler: abcXyzClassify },
  { def: safetyStockDef, handler: calcSafetyStockTool },
  { def: reorderPointDef, handler: calcReorderPointTool },
  { def: slowMovingDef, handler: detectSlowMovingTool },
  { def: forecastDef, handler: forecastDemandTool },
];

const toolsByName = new Map(TOOLS.map((t) => [t.def.name, t]));

const server = new Server(
  { name: "sap-ewm-io-agent", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS.map((t) => t.def),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const tool = toolsByName.get(name);
  if (!tool) {
    return {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    };
  }

  try {
    const result = await tool.handler(args ?? {});
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Error: ${err.message}` }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("sap-ewm-io-agent MCP server running on stdio.");
}

main().catch((err) => {
  console.error("Fatal error starting sap-ewm-io-agent MCP server:", err);
  process.exit(1);
});
