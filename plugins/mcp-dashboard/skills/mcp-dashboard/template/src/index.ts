// Entry point: finds the route, checks who is calling, turns errors into answers.
import { errorMessage, HttpError } from "./core/errors.ts";
import { findRoute } from "./core/router.ts";
import { isManager, sameOrigin } from "./core/session.ts";
import type { Env } from "./env.ts";
import { routes } from "./routes/index.ts";

export { Store } from "./store/index.ts";

async function handle(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/$/, "") || "/";
  // Checked here, before looking for the route, so that no route can forget it.
  if (path.startsWith("/api/") && !(await isManager(req, env))) throw new HttpError("unauthorized", 401);
  if (path.startsWith("/auth/") && req.method !== "GET" && !sameOrigin(req)) {
    throw new HttpError("cross-origin request refused", 403);
  }
  const route = findRoute(routes, req.method === "HEAD" ? "GET" : req.method, path);
  if (!route) throw new HttpError("not found", 404);
  const body = async () => (await req.json<Record<string, unknown>>().catch(() => null)) ?? {};
  return route.handler({ req, env, ctx, params: route.params, body });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 502;
      if (status >= 500) console.error(e);
      const headers = { "cache-control": "no-store", ...(status === 401 && { "www-authenticate": "Bearer" }) };
      return Response.json({ error: errorMessage(e) }, { status, headers });
    }
  },
} satisfies ExportedHandler<Env>;
