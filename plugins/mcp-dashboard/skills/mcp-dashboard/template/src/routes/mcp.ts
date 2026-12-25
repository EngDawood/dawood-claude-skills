import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { requireCaller } from "../core/caller.ts";
import { HttpError } from "../core/errors.ts";
import { mcpServer } from "../core/mcp-server.ts";
import type { Handler } from "../core/router.ts";

/** The MCP server: stateless Streamable HTTP. */
export const mcp: Handler = async (c) => {
  const caller = await requireCaller(c, true);
  // There is no stream to resume and no session to end.
  if (c.req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  if (
    caller.publicTools &&
    Array.isArray(
      await c.req
        .clone()
        .json()
        .catch(() => null),
    )
  ) {
    throw new HttpError("without an API key, send one message per request"); // else a batch would count once
  }
  const server = mcpServer(c.env, c.ctx, caller);
  const options = { sessionIdGenerator: undefined, enableJsonResponse: true };
  const transport = new WebStandardStreamableHTTPServerTransport(options);
  try {
    await server.connect(transport);
    return await transport.handleRequest(c.req);
  } finally {
    await server.close().catch(() => undefined);
  }
};
