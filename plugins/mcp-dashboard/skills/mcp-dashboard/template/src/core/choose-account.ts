// Which account a call uses.
import { type Env, store } from "../env.ts";
import type { Account } from "../store/types.ts";
import type { Caller } from "./caller.ts";
import { HttpError } from "./errors.ts";

/** Accounts the caller may use, its default first. */
export async function visibleAccounts(env: Env, caller: Caller): Promise<Account[]> {
  const all = await store(env).accounts();
  return caller.accountIds ? caller.accountIds.flatMap((id) => all.find((a) => a.id === id) ?? []) : all;
}

/** For the accounts_list tool. Never holds credentials. */
export const listAccounts = async (env: Env, caller: Caller) =>
  (await visibleAccounts(env, caller)).map(({ name, label, enabled, status, lastError }) => ({
    name,
    label,
    enabled,
    status,
    lastError,
  }));

export async function chooseAccount(env: Env, caller: Caller, wanted?: string): Promise<Account> {
  const accounts = await visibleAccounts(env, caller);
  const name = wanted?.trim().toLowerCase();
  if (!name) {
    const first = accounts.find((a) => a.enabled);
    if (first) return first;
    throw new HttpError("this key has no enabled account; connect one in the dashboard", 403);
  }
  const hit =
    accounts.find((a) => a.id === name || a.name.toLowerCase() === name) ??
    accounts.find((a) => a.label?.toLowerCase() === name);
  if (!hit) throw new HttpError(`no account "${wanted}" for this key; call accounts_list to see its accounts`, 403);
  if (!hit.enabled) throw new HttpError(`account "${hit.name}" is disabled in the dashboard`, 403);
  return hit;
}
