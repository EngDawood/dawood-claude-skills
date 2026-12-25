import { connector } from "#service";
import type { Check, Credentials } from "../../core/connector.ts";
import { errorMessage, HttpError, notFound } from "../../core/errors.ts";
import { type Body, textOf } from "../../core/input.ts";
import type { Context } from "../../core/router.ts";
import { type Env, store } from "../../env.ts";
import type { Account, Taken } from "../../store/types.ts";

export async function findAccount({ env, params }: Context): Promise<Account> {
  const account = await store(env).account(params.id);
  if (!account) throw notFound("account");
  return account;
}

export async function openCredentials({ env, params }: Context): Promise<Credentials> {
  const credentials = await store(env).credentials(params.id);
  if (credentials) return credentials;
  throw new HttpError("the credentials cannot be decrypted: ENCRYPTION_KEY was changed. Replace them", 409);
}

/** The filled-in form, cleaned up. */
export function readCredentials(value: unknown): Credentials {
  const given = (value ?? {}) as Body;
  const credentials: Credentials = {};
  for (const field of connector!.fields) {
    const text = textOf(given[field.name]);
    if (text) credentials[field.name] = text;
    else if (!field.optional) throw new HttpError(`${field.label} is required`);
  }
  return connector!.normalize?.(credentials) ?? credentials;
}

/** Asks the service. Throws when it refuses the credentials. */
export async function checkCredentials(credentials: Credentials, env: Env) {
  const unknown = (e: unknown): Check => ({ status: "unknown", error: errorMessage(e) });
  const result = await connector!.check(credentials, env).catch(unknown);
  if (result.status === "failed") throw new HttpError(result.error);
  return result;
}

/** The store answers with the account, or with the value that is already used. */
export function saved(result: Account | Taken | null, name = ""): Account {
  if (result === null) throw notFound("account");
  if (result === "name") throw new HttpError(`the name "${name}" is taken`, 409);
  if (result !== "identity") return result;
  throw new HttpError("this account is already connected; replace its credentials instead", 409);
}
