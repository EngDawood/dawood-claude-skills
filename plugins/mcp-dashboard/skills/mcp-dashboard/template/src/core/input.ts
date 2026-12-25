// Checks shared by the routes that change something.
import type { Env } from "../env.ts";
import { HttpError } from "./errors.ts";

export type Body = Record<string, unknown>;

export const textOf = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
export const flagOf = (value: unknown) => (typeof value === "boolean" ? value : undefined);

/** Name in a change request: absent means keep, blank is a mistake. */
export function nameOf(body: Body): string | undefined {
  const name = textOf(body.name);
  if (body.name !== undefined && !name) throw new HttpError("name cannot be empty");
  if (name && name.length > 60) throw new HttpError("name is too long (60 characters at most)");
  return name;
}

export function needsEncryption(env: Env) {
  if (!env.ENCRYPTION_KEY)
    throw new HttpError("set the ENCRYPTION_KEY secret first: nothing is stored unencrypted", 503);
}
