// The dashboard's API: accounts, API keys, usage, logins. The caller is already known to be a manager.
import { connector, tools } from "#service";
import { config } from "../config.ts";
import { type Env, store } from "../env.ts";
import { adminEmails, emailLoginReady, sessionCookie } from "./auth.ts";
import { errorMessage, HttpError } from "./errors.ts";
import type { Check, Connector, Credentials } from "./service.ts";
import { type Account, type AccountPatch, type KeySettings, USAGE_DAYS } from "./store.ts";

type Body = Record<string, unknown>;

/** Never cached: these answers can hold secrets. */
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const notFound = (what: string) => new HttpError(`${what} not found`, 404);
const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

function needsEncryption(env: Env) {
  if (!env.ENCRYPTION_KEY) throw new HttpError("set the ENCRYPTION_KEY secret first: nothing is stored unencrypted", 503);
}

/** Name in a change request: absent means keep, blank is a mistake. */
function newName(body: Body): string | undefined {
  const name = text(body.name);
  if (body.name !== undefined && !name) throw new HttpError("name cannot be empty");
  if (name && name.length > 60) throw new HttpError("name is too long (60 characters at most)");
  return name;
}

function readCredentials(c: Connector, value: unknown): Credentials {
  const given = (value ?? {}) as Body;
  const credentials: Credentials = {};
  for (const f of c.fields) {
    const v = text(given[f.name]);
    if (v) credentials[f.name] = v;
    else if (!f.optional) throw new HttpError(`${f.label} is required`);
  }
  return c.normalize?.(credentials) ?? credentials;
}

const check = (c: Connector, credentials: Credentials, env: Env): Promise<Check> =>
  c.check(credentials, env).catch((e) => ({ status: "unknown", error: errorMessage(e) }));

/** The store answers with the value that is already used, or with the account. */
function saved(result: Account | "name" | "identity" | null, name = ""): Account {
  if (result === null) throw notFound("account");
  if (result === "name") throw new HttpError(`the name "${name}" is taken`, 409);
  if (result === "identity") throw new HttpError("this account is already connected; replace its credentials instead", 409);
  return result;
}

async function addAccount(env: Env, c: Connector, body: Body): Promise<Response> {
  needsEncryption(env);
  const credentials = readCredentials(c, body.credentials);
  const wanted = newName({ name: text(body.name) });
  const result = await check(c, credentials, env);
  if (result.status === "failed") throw new HttpError(result.error);
  const ok = result.status === "ok" ? result : null;
  const name = wanted ?? ok?.label.slice(0, 60);
  if (!name) throw new HttpError(`the account could not be tested (${(result as { error: string }).error}); give it a name to save it anyway`);
  const account = saved(await store(env).addAccount({
    name, credentials, label: ok?.label ?? null, identity: ok?.identity ?? null,
    status: result.status, lastError: ok ? null : (result as { error: string }).error,
  }), name);
  return json({ account }, 201);
}

async function patchAccount(env: Env, c: Connector, target: Account, body: Body): Promise<Response> {
  const patch: AccountPatch = { name: newName(body) };
  if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
  if (body.credentials !== undefined) {
    needsEncryption(env);
    const credentials = readCredentials(c, body.credentials);
    const result = await check(c, credentials, env);
    if (result.status === "failed") throw new HttpError(result.error);
    // API keys point at this account, so it must stay the same one.
    if (result.status === "ok" && target.identity && result.identity !== target.identity) {
      throw new HttpError(`these credentials belong to a different account (${result.label}); add it as a new one`, 409);
    }
    Object.assign(patch, { credentials, status: result.status, lastError: null }, result.status === "ok"
      ? { identity: result.identity, label: result.label }
      : { lastError: result.error });
  }
  if (Object.values(patch).every((v) => v === undefined)) throw new HttpError("nothing to change: send name, enabled or credentials");
  return json({ account: saved(await store(env).patchAccount(target.id, patch), patch.name) });
}

async function handleAccounts(req: Request, env: Env, c: Connector, id: string, action: string, body: Body): Promise<Response> {
  const s = store(env);
  const route = `${req.method} ${action}`.trim();
  if (!id) {
    if (route === "GET") return json({ accounts: await s.accounts() });
    if (route === "POST") return addAccount(env, c, body);
    throw notFound("route");
  }
  const target = (await s.accounts()).find((a) => a.id === id);
  if (!target) throw notFound("account");
  if (route === "GET") return json({ account: target });
  if (route === "PATCH") return patchAccount(env, c, target, body);
  if (route === "DELETE") return json({ ok: await s.deleteAccount(id) });

  const credentials = await s.credentials(id);
  if (!credentials) throw new HttpError("the credentials cannot be decrypted: ENCRYPTION_KEY was changed. Replace them", 409);
  if (route === "GET credentials") return json({ credentials });
  if (route === "GET quota") return json({ quota: c.quota ? await c.quota(credentials, env) : [] });
  if (route === "POST test") {
    const result = await check(c, credentials, env);
    // An outage says nothing about the credentials, so the status stays.
    const patch: AccountPatch = result.status === "ok"
      ? { status: "ok", lastError: null, label: result.label, identity: result.identity }
      : result.status === "failed" ? { status: "failed", lastError: result.error } : {};
    return json({ result, account: saved(await s.patchAccount(id, patch)) });
  }
  throw notFound("route");
}

async function readKey(env: Env, body: Body): Promise<Partial<KeySettings>> {
  const out: Partial<KeySettings> = { name: newName(body) };
  if (body.access !== undefined) {
    if (body.access !== "read" && body.access !== "write") throw new HttpError('access must be "read" or "write"');
    out.access = body.access;
  }
  if (body.expiresAt !== undefined) {
    const at = body.expiresAt === null ? null : new Date(String(body.expiresAt));
    if (at && !(at.getTime() > Date.now())) throw new HttpError("the expiry date must be in the future");
    out.expiresAt = at && at.toISOString();
  }
  if (connector && body.accountIds !== undefined) {
    const ids = Array.isArray(body.accountIds) ? [...new Set(body.accountIds.map(String))] : [];
    if (!ids.length) throw new HttpError("choose at least one account");
    const known = (await store(env).accounts()).map((a) => a.id);
    if (ids.some((id) => !known.includes(id))) throw notFound("account");
    out.accountIds = ids;
  }
  return out;
}

async function handleKeys(req: Request, env: Env, id: string, action: string, body: Body): Promise<Response> {
  const s = store(env);
  const route = `${req.method} ${action}`.trim();
  if (!id) {
    if (route === "GET") return json({ keys: await s.keys() });
    if (route !== "POST") throw notFound("route");
    needsEncryption(env);
    const { name, access = "write", accountIds = [], expiresAt = null } = await readKey(env, body);
    if (!name) throw new HttpError("name is required");
    if (connector && !accountIds.length) throw new HttpError("choose at least one account");
    return json(await s.addKey({ name, access, accountIds, expiresAt }), 201);
  }
  if (route === "PATCH") {
    const settings = await readKey(env, body);
    const key = await s.patchKey(id, { ...settings, enabled: typeof body.enabled === "boolean" ? body.enabled : undefined });
    if (!key) throw notFound("API key");
    return json({ key });
  }
  if (route === "DELETE") {
    if (!(await s.deleteKey(id))) throw notFound("API key");
    return json({ ok: true });
  }
  if (!(await s.keys()).some((k) => k.id === id)) throw notFound("API key");
  if (route === "GET token") {
    const token = await s.keyToken(id);
    if (!token) throw new HttpError("this key cannot be decrypted: ENCRYPTION_KEY was changed. Regenerate it", 409);
    return json({ token });
  }
  if (route === "POST regenerate") {
    needsEncryption(env);
    return json({ token: await s.regenerateKey(id) });
  }
  throw notFound("route");
}

/** `path` starts with /api/. */
export async function handleApi(req: Request, env: Env, path: string): Promise<Response> {
  const [, , resource, id = "", action = "", ...rest] = path.split("/");
  if (rest.length) throw notFound("route");
  const body = req.method === "GET" ? {} : (((await req.json().catch(() => null)) ?? {}) as Body);

  if (resource === "accounts" && connector) return handleAccounts(req, env, connector, id, action, body);
  if (resource === "keys") return handleKeys(req, env, id, action, body);
  const route = `${req.method} ${path.slice(5)}`;
  if (route === "GET meta") {
    return json({
      name: config.name,
      title: config.title,
      emails: adminEmails(env),
      emailLogin: emailLoginReady(env),
      connector: connector && { noun: connector.noun, help: connector.help, fields: connector.fields, quota: Boolean(connector.quota) },
      tools: tools.map(({ name, title, description, access }) => ({ name, title, description, access })),
    });
  }
  if (route === "GET usage") {
    const q = new URL(req.url).searchParams;
    const days = Math.min(Math.max(Math.trunc(Number(q.get("days"))) || 30, 1), USAGE_DAYS);
    return json(await store(env).usage(days, q.get("key") || null, q.get("account") || null));
  }
  const cookie = sessionCookie(req) ?? "";
  if (route === "GET sessions") {
    const sessions = await store(env).sessions(cookie);
    return json({ sessions: sessions.map((s) => ({ ...s, subject: s.subject.replace(/^email:|^token:.*/, "") || null })) });
  }
  if (route === "DELETE sessions") {
    await store(env).endOtherSessions(cookie);
    return json({ ok: true });
  }
  throw notFound("route");
}
