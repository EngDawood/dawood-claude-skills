// Calls without an API key: only the tools the owner made public, and only so many per visitor.
import { tools } from "#service";
import { type Env, store } from "../env.ts";
import type { Caller } from "./caller.ts";
import { HttpError } from "./errors.ts";
import { canBePublic } from "./tool-rules.ts";

/** Checked against the code each time: a tool that starts to change things stops being public. */
export async function publicToolNames(env: Env): Promise<string[]> {
  if (!env.PUBLIC_LIMIT || !tools.some(canBePublic)) return [];
  const chosen = await store(env).publicTools();
  return tools.filter((t) => canBePublic(t) && chosen.includes(t.name)).map((t) => t.name);
}

/** null when nothing is public. */
export async function publicCaller(req: Request, env: Env): Promise<Caller | null> {
  if (!env.PUBLIC_LIMIT || !tools.some(canBePublic)) return null;
  const visitor = req.headers.get("cf-connecting-ip") ?? "local";
  const { success } = await env.PUBLIC_LIMIT.limit({ key: visitor });
  if (!success) throw new HttpError("too many requests without an API key; try again in a minute", 429);
  const publicTools = await publicToolNames(env);
  return publicTools.length ? { keyId: "public", access: "read", accountIds: [], publicTools } : null;
}
