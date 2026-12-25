import { type Env, store } from "../env.ts";
import type { Caller } from "./caller.ts";
import { chooseAccount } from "./choose-account.ts";
import { HttpError } from "./errors.ts";
import type { ToolContext } from "./tool.ts";

const NO_ACCOUNT = { id: "", name: "", label: null };

/** What a tool gets besides its arguments: the account the caller chose, unless `caller` is null. */
export async function toolContext(env: Env, ctx: ExecutionContext, caller: Caller | null, wanted?: string) {
  const context: ToolContext = { env, ctx, account: NO_ACCOUNT, credentials: {}, saveCredentials: async () => {} };
  if (!caller) return context;

  const account = await chooseAccount(env, caller, wanted);
  const credentials = await store(env).credentials(account.id);
  if (!credentials) {
    const text = `the credentials of "${account.name}" cannot be decrypted: ENCRYPTION_KEY was changed.`;
    throw new HttpError(`${text} Enter them again in the dashboard`, 409);
  }
  context.account = account;
  context.credentials = credentials;
  context.saveCredentials = async (fresh) => {
    await store(env).patchAccount(account.id, { credentials: fresh });
    context.credentials = fresh;
  };
  return context;
}
