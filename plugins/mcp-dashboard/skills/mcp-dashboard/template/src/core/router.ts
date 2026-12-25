// Finds the handler of a request in a table of routes.
import type { Env } from "../env.ts";

export interface Context {
  req: Request;
  env: Env;
  ctx: ExecutionContext;
  /** The parts of the path written as ":name" in the route. */
  params: Record<string, string>;
  /** The JSON body, or {} when there is none. */
  body(): Promise<Record<string, unknown>>;
}

export type Handler = (c: Context) => Response | Promise<Response>;
/** Handlers by "METHOD /path/:id"; "*" stands for every method. */
export type Routes = Record<string, Handler>;

function match(pattern: string, path: string): Record<string, string> | null {
  const wanted = pattern.split("/");
  const given = path.split("/");
  if (wanted.length !== given.length) return null;
  const params: Record<string, string> = {};
  for (const [i, part] of wanted.entries()) {
    if (part.startsWith(":") && given[i]) params[part.slice(1)] = given[i];
    else if (part !== given[i]) return null;
  }
  return params;
}

export function findRoute(routes: Routes, method: string, path: string) {
  for (const [route, handler] of Object.entries(routes)) {
    const [wantedMethod, pattern] = route.split(" ");
    const params = wantedMethod === method || wantedMethod === "*" ? match(pattern, path) : null;
    if (params) return { handler, params };
  }
  return null;
}

/** Never cached: these answers can hold secrets. */
export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });
