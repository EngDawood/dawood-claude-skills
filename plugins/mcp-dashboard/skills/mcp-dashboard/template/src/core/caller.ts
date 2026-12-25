// Who is calling a tool: the admin token, or an API key.
import { type Env, store } from "../env.ts";
import type { Access } from "../store/types.ts";
import { isAdminToken } from "./admin.ts";
import { HttpError } from "./errors.ts";
import { publicCaller } from "./public-access.ts";
import type { Context } from "./router.ts";

export interface Caller {
  /** "admin" for ADMIN_TOKEN, otherwise the id of the API key. */
  keyId: string;
  access: Access;
  /** Accounts it may use, the default first; null means every account. */
  accountIds: string[] | null;
  /** Set for callers without a key: the only tools they may use. */
  publicTools?: string[];
}

export const headerToken = (req: Request) =>
  req.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1]
    .trim() ?? req.headers.get("x-api-key")?.trim();

async function authenticate(req: Request, env: Env, allowQuery: boolean): Promise<Caller | null> {
  const header = headerToken(req);
  if (header && (await isAdminToken(header, env))) return { keyId: "admin", access: "write", accountIds: null };
  const token = header || (allowQuery && new URL(req.url).searchParams.get("token"));
  if (!token) return publicCaller(req, env);
  const key = await store(env).findKey(token);
  return key && { keyId: key.id, access: key.access, accountIds: key.accountIds };
}

/**
 * The caller, or a 401. `allowQuery` accepts ?token= for MCP clients that cannot
 * send headers; URLs end up in logs, so only an API key works there.
 */
export async function requireCaller({ req, env }: Context, allowQuery = false): Promise<Caller> {
  const caller = await authenticate(req, env, allowQuery);
  if (caller) return caller;
  throw new HttpError("unauthorized: send an API key from the dashboard as Authorization: Bearer <key>", 401);
}
