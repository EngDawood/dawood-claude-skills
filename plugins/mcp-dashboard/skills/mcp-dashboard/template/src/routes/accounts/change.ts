import { HttpError } from "../../core/errors.ts";
import { flagOf, nameOf, needsEncryption } from "../../core/input.ts";
import { type Context, type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import type { Account, AccountPatch } from "../../store/types.ts";
import { checkCredentials, findAccount, readCredentials, saved } from "./shared.ts";

async function newCredentials(value: unknown, target: Account, { env }: Context): Promise<AccountPatch> {
  needsEncryption(env);
  const credentials = readCredentials(value);
  const result = await checkCredentials(credentials, env);
  if (result.status !== "ok") return { credentials, status: "unknown", lastError: result.error };
  const { identity, label } = result;
  // API keys point at this account, so it must stay the same one.
  if (target.identity && identity !== target.identity) {
    throw new HttpError(`these credentials belong to a different account (${label}); add it as a new one`, 409);
  }
  return { credentials, status: "ok", lastError: null, identity, label };
}

/** Changes the name, the switch, or the credentials. */
export const changeAccount: Handler = async (c) => {
  const target = await findAccount(c);
  const body = await c.body();
  const patch: AccountPatch = {};
  const name = nameOf(body);
  const enabled = flagOf(body.enabled);
  if (name) patch.name = name;
  if (enabled !== undefined) patch.enabled = enabled;
  if (body.credentials !== undefined) Object.assign(patch, await newCredentials(body.credentials, target, c));
  if (!Object.keys(patch).length) throw new HttpError("nothing to change: send name, enabled or credentials");
  return json({ account: saved(await store(c.env).patchAccount(target.id, patch), name) });
};
