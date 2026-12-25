// /            the public home page, with the login buttons
// /app/        the dashboard: static files in public/app/, served before this code runs
// /auth, /api  its login and its data
// /mcp         the MCP server
// /v1/tools    the same tools over plain HTTP
import { handleApi } from "./core/api.ts";
import { authenticate, handleAuth, isManager } from "./core/auth.ts";
import { errorMessage, HttpError } from "./core/errors.ts";
import { landingPage } from "./core/landing.ts";
import { handleHttpTool, handleMcp } from "./core/tools.ts";
import type { Env } from "./env.ts";

export { Store } from "./core/store.ts";

async function handle(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/$/, "") || "/";

  if (path === "/" && (req.method === "GET" || req.method === "HEAD")) return landingPage(req, env);
  if (path.startsWith("/auth/")) return handleAuth(req, env, ctx, path);
  if (path.startsWith("/api/")) {
    if (!(await isManager(req, env))) throw new HttpError("unauthorized", 401);
    return handleApi(req, env, path);
  }
  if (path === "/mcp" || path.startsWith("/v1/tools")) {
    const caller = await authenticate(req, env, path === "/mcp");
    if (!caller) throw new HttpError("unauthorized: send an API key from the dashboard as Authorization: Bearer <key>", 401);
    return path === "/mcp" ? handleMcp(req, env, ctx, caller) : handleHttpTool(req, env, ctx, caller, path);
  }
  throw new HttpError("not found", 404);
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 502;
      if (status >= 500) console.error(e);
      return Response.json({ error: errorMessage(e) }, {
        status,
        headers: { "cache-control": "no-store", ...(status === 401 ? { "www-authenticate": "Bearer" } : {}) },
      });
    }
  },
} satisfies ExportedHandler<Env>;
