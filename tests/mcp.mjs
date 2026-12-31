import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import assert from "node:assert/strict";
const client = new Client({ name: "test", version: "1" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [process.argv[2] || "apps/cli/index.js", "mcp", "--demo"],
  }),
);
try {
  assert.equal((await client.listTools()).tools.length, 6);
  const result = await client.callTool({
    name: "trace_request",
    arguments: { route: "POST /bookings" },
  });
  assert.ok(
    JSON.parse(result.content[0].text)[0].some((s) => s.name === "insert"),
  );
  console.log("MCP booking trace passed");
} finally {
  await client.close();
}
