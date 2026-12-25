// Runs one tool call as the caller: picks the account, counts the call, tracks the account's health.
import { connector } from "#service";
import { type Env, store } from "../env.ts";
import type { Caller } from "./auth.ts";
import { HttpError } from "./errors.ts";
import type { Tool, ToolContext } from "./service.ts";
import type { Account, UsageEvent } from "./store.ts";

/** Accounts the caller may use, its default first. */
export async function visibleAccounts(env: Env, caller: Caller): Promise<Account[]> {
  const all = await store(env).accounts();
  return caller.accountIds ? caller.accountIds.flatMap((id) => all.find((a) => a.id === id) ?? []) : all;
}

async function chooseAccount(env: Env, caller: Caller, wanted?: string): Promise<Account> {
  const accounts = await visibleAccounts(env, caller);
  const name = wanted?.trim().toLowerCase();
  if (name) {
    const hit =
      accounts.find((a) => a.id === name || a.name.toLowerCase() === name) ??
      accounts.find((a) => a.label?.toLowerCase() === name);
    if (!hit) throw new HttpError(`no account "${wanted}" for this key; call accounts_list to see its accounts`, 403);
    if (!hit.enabled) throw new HttpError(`account "${hit.name}" is disabled in the dashboard`, 403);
    return hit;
  }
  const first = accounts.find((a) => a.enabled);
  if (!first) throw new HttpError("this key has no enabled account; connect one in the dashboard", 403);
  return first;
}

export async function runTool(
  env: Env, ctx: ExecutionContext, caller: Caller, tool: Tool, args: Record<string, unknown>, wanted?: string
): Promise<unknown> {
  if (tool.access === "write" && caller.access !== "write") throw new HttpError("this API key is read-only", 403);

  const context: ToolContext = {
    env, ctx, account: { id: "", name: "", label: null }, credentials: {}, saveCredentials: async () => {},
  };
  if (connector) {
    const account = await chooseAccount(env, caller, wanted);
    const credentials = await store(env).credentials(account.id);
    if (!credentials) {
      throw new HttpError(`the credentials of "${account.name}" cannot be decrypted: ENCRYPTION_KEY was changed. Enter them again in the dashboard`, 409);
    }
    context.account = account;
    context.credentials = credentials;
    context.saveCredentials = async (fresh) => {
      await store(env).patchAccount(account.id, { credentials: fresh });
      context.credentials = fresh;
    };
  }

  const record = (ok: boolean, session?: UsageEvent["session"]) =>
    ctx.waitUntil(
      Promise.resolve(store(env).record({ keyId: caller.keyId, accountId: context.account.id, tool: tool.name, ok, session }))
        .catch((e) => console.error("usage not recorded:", e))
    );
  try {
    const result = await tool.run(args, context);
    record(true, connector ? { ok: true } : undefined);
    return result;
  } catch (e) {
    if (e instanceof HttpError) throw e; // refused before the service was asked
    const problem = connector?.rejected(e);
    record(false, problem ? { ok: false, error: problem } : undefined);
    if (problem) throw new Error(`account "${context.account.name}": ${problem}`);
    throw e;
  }
}
