import { connector } from "#service";
import { HttpError, notFound } from "../../core/errors.ts";
import { type Body, nameOf } from "../../core/input.ts";
import { type Env, store } from "../../env.ts";
import type { Access, KeySettings } from "../../store/types.ts";

function readAccess(value: unknown): Access {
  if (value === "read" || value === "write") return value;
  throw new HttpError('access must be "read" or "write"');
}

function readExpiry(value: unknown): string | null {
  if (value === null) return null;
  const at = new Date(String(value));
  if (at.getTime() > Date.now()) return at.toISOString();
  throw new HttpError("the expiry date must be in the future");
}

async function readAccounts(value: unknown, env: Env): Promise<string[]> {
  const ids = Array.isArray(value) ? [...new Set(value.map(String))] : [];
  if (!ids.length) throw new HttpError("choose at least one account");
  const known = (await store(env).accounts()).map((a) => a.id);
  if (ids.some((id) => !known.includes(id))) throw notFound("account");
  return ids;
}

/** The settings that were sent; the others are left out. */
export async function readSettings(env: Env, body: Body): Promise<Partial<KeySettings>> {
  const settings: Partial<KeySettings> = {};
  const name = nameOf(body);
  if (name) settings.name = name;
  if (body.access !== undefined) settings.access = readAccess(body.access);
  if (body.expiresAt !== undefined) settings.expiresAt = readExpiry(body.expiresAt);
  if (connector && body.accountIds !== undefined) settings.accountIds = await readAccounts(body.accountIds, env);
  return settings;
}
