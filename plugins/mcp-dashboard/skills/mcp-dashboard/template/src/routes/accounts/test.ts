import { connector } from "#service";
import type { Check } from "../../core/connector.ts";
import { errorMessage } from "../../core/errors.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import type { AccountPatch } from "../../store/types.ts";
import { openCredentials, saved } from "./shared.ts";

function toPatch(result: Check): AccountPatch {
  if (result.status === "ok") {
    return { status: "ok", lastError: null, label: result.label, identity: result.identity };
  }
  // An outage says nothing about the credentials, so the status stays.
  return result.status === "failed" ? { status: "failed", lastError: result.error } : {};
}

/** Asks the service whether the saved credentials still work. */
export const testAccount: Handler = async (c) => {
  const credentials = await openCredentials(c);
  const unknown = (e: unknown): Check => ({ status: "unknown", error: errorMessage(e) });
  const result = await connector!.check(credentials, c.env).catch(unknown);
  return json({ result, account: saved(await store(c.env).patchAccount(c.params.id, toPatch(result))) });
};
