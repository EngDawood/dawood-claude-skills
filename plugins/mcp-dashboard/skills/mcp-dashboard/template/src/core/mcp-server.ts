// The service's tools as an MCP server, for one request of one caller.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { connector, instructions } from "#service";
import { config } from "../config.ts";
import type { Env } from "../env.ts";
import type { Caller } from "./caller.ts";
import { listAccounts } from "./choose-account.ts";
import { errorMessage } from "./errors.ts";
import { runTool } from "./run-tool.ts";
import { allowedTools, inputOf } from "./tool-rules.ts";

const text = (data: unknown) => {
  const shown = typeof data === "string" ? data : JSON.stringify(data ?? null, null, 2);
  return { content: [{ type: "text" as const, text: shown }] };
};

/** Errors become an answer the model can read and act on. */
const respond = (run: () => Promise<unknown>) => run().then(text, (e) => ({ ...text(errorMessage(e)), isError: true }));

export function mcpServer(env: Env, ctx: ExecutionContext, caller: Caller): McpServer {
  const server = new McpServer({ name: config.name, version: "1.0.0" }, { instructions });
  if (connector && !caller.publicTools) {
    const about = {
      title: "List accounts",
      description: `List each ${connector.noun} this key can use, the default one first. Never returns credentials.`,
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    };
    server.registerTool("accounts_list", about, () => respond(() => listAccounts(env, caller)));
  }
  for (const tool of allowedTools(caller)) {
    const about = {
      title: tool.title,
      description: tool.description,
      inputSchema: inputOf(tool),
      annotations: { readOnlyHint: tool.access === "read", destructiveHint: !!tool.destructive, openWorldHint: true },
    };
    const run = (args: Record<string, unknown>) => respond(() => runTool(env, ctx, caller, tool, args));
    server.registerTool(tool.name, about, run);
  }
  return server;
}
