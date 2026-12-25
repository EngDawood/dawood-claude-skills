// The service's tools over MCP (stateless Streamable HTTP) and as POST /v1/tools/<name>.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { connector, instructions, tools } from "#service";
import { z } from "zod";
import { config } from "../config.ts";
import type { Env } from "../env.ts";
import type { Caller } from "./auth.ts";
import { errorMessage, HttpError } from "./errors.ts";
import { runTool, visibleAccounts } from "./run.ts";
import type { Tool } from "./service.ts";

const accountParam = z.string().optional().describe("Account name from accounts_list; omit for the default account");

const inputOf = (tool: Tool): z.ZodRawShape => (connector ? { ...tool.input, account: accountParam } : tool.input);
const allowed = (caller: Caller) => tools.filter((t) => t.access === "read" || caller.access === "write");

const listAccounts = async (env: Env, caller: Caller) =>
  (await visibleAccounts(env, caller)).map(({ name, label, enabled, status, lastError }) => ({ name, label, enabled, status, lastError }));

const text = (data: unknown) => ({
  content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data ?? null, null, 2) }],
});

async function respond(run: () => Promise<unknown>) {
  try {
    return text(await run());
  } catch (e) {
    return { ...text(errorMessage(e)), isError: true };
  }
}

export async function handleMcp(req: Request, env: Env, ctx: ExecutionContext, caller: Caller): Promise<Response> {
  // Stateless: there is no stream to resume and no session to end.
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const server = new McpServer({ name: config.name, version: "1.0.0" }, { instructions });
  if (connector) {
    server.registerTool("accounts_list", {
      title: "List accounts",
      description: `List each ${connector.noun} this key can use, the default one first. Never returns credentials.`,
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    }, () => respond(() => listAccounts(env, caller)));
  }
  for (const tool of allowed(caller)) {
    server.registerTool(tool.name, {
      title: tool.title,
      description: tool.description,
      inputSchema: inputOf(tool),
      annotations: { readOnlyHint: tool.access === "read", destructiveHint: Boolean(tool.destructive), openWorldHint: true },
    }, (args: Record<string, unknown>) =>
      respond(() => {
        const { account, ...rest } = args;
        return connector
          ? runTool(env, ctx, caller, tool, rest, account as string | undefined)
          : runTool(env, ctx, caller, tool, args);
      }));
  }
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(req);
  } finally {
    await server.close().catch(() => undefined);
  }
}

/** GET /v1/tools lists them; POST /v1/tools/<name> runs one with its arguments as JSON. */
export async function handleHttpTool(
  req: Request, env: Env, ctx: ExecutionContext, caller: Caller, path: string
): Promise<Response> {
  const name = path.slice("/v1/tools/".length);
  if (!name && req.method === "GET") {
    return Response.json({
      tools: allowed(caller).map((t) => ({ name: t.name, title: t.title, description: t.description, input: z.toJSONSchema(z.object(inputOf(t))) })),
    });
  }
  if (req.method !== "POST") throw new HttpError("use POST /v1/tools/<name>", 405);
  if (connector && name === "accounts_list") return Response.json({ result: await listAccounts(env, caller) });
  const tool = tools.find((t) => t.name === name);
  if (!tool) throw new HttpError(`unknown tool: ${name}`, 404);
  const parsed = z.object(inputOf(tool)).safeParse((await req.json().catch(() => null)) ?? {});
  if (!parsed.success) throw new HttpError(z.prettifyError(parsed.error));
  const { account, ...rest } = parsed.data as Record<string, unknown>;
  const result = await (connector
    ? runTool(env, ctx, caller, tool, rest, account as string | undefined)
    : runTool(env, ctx, caller, tool, parsed.data as Record<string, unknown>));
  return Response.json({ result: result ?? null });
}
