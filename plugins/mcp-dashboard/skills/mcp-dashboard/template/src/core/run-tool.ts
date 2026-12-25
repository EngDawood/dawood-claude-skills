// Runs one tool call as the caller: counts it, and tracks the account's health.
import { connector } from "#service";
import { type Env, store } from "../env.ts";
import type { UsageEvent } from "../store/types.ts";
import type { Caller } from "./caller.ts";
import { HttpError } from "./errors.ts";
import { toolContext } from "./tool-context.ts";
import { allowedTools, usesAccount } from "./tool-rules.ts";
import type { Tool } from "./tool.ts";

type Args = Record<string, unknown>;

export async function runTool(env: Env, ctx: ExecutionContext, caller: Caller, tool: Tool, given: Args) {
  if (!allowedTools(caller).includes(tool)) {
    if (caller.publicTools) throw new HttpError("this tool needs an API key", 401);
    throw new HttpError("this API key is read-only", 403);
  }
  const { account: wanted, ...rest } = given;
  const withAccount = usesAccount(tool);
  const context = await toolContext(env, ctx, withAccount ? caller : null, wanted as string | undefined);

  const record = (ok: boolean, session?: UsageEvent["session"]) => {
    const event = { keyId: caller.keyId, accountId: context.account.id, tool: tool.name, ok, session };
    ctx.waitUntil(Promise.resolve(store(env).record(event)).catch((e) => console.error("usage not recorded:", e)));
  };
  try {
    const result = await tool.run(withAccount ? rest : given, context);
    record(true, withAccount ? { ok: true } : undefined);
    return result;
  } catch (e) {
    if (e instanceof HttpError) throw e; // refused before the service was asked
    const problem = withAccount ? connector?.rejected(e) : undefined;
    record(false, problem ? { ok: false, error: problem } : undefined);
    throw problem ? new Error(`account "${context.account.name}": ${problem}`) : e;
  }
}
