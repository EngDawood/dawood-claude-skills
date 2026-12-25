import { HttpError } from "../../core/errors.ts";
import { nameOf, needsEncryption, textOf } from "../../core/input.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import type { NewAccount } from "../../store/types.ts";
import { checkCredentials, readCredentials, saved } from "./shared.ts";

/** Connects an account. During an outage it is saved untested, if it has a name. */
export const addAccount: Handler = async ({ env, body }) => {
  needsEncryption(env);
  const given = await body();
  const credentials = readCredentials(given.credentials);
  const wanted = nameOf({ name: textOf(given.name) });
  const result = await checkCredentials(credentials, env);

  const found: Omit<NewAccount, "name" | "credentials"> =
    result.status === "ok"
      ? { status: "ok", label: result.label, identity: result.identity, lastError: null }
      : { status: "unknown", label: null, identity: null, lastError: result.error };
  const name = wanted ?? found.label?.slice(0, 60);
  if (!name) {
    throw new HttpError(`the account could not be tested (${found.lastError}); give it a name to save it anyway`);
  }
  const account = saved(await store(env).addAccount({ ...found, name, credentials }), name);
  return json({ account }, 201);
};
