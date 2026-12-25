import { connector } from "#service";
import { HttpError } from "../../core/errors.ts";
import { needsEncryption } from "../../core/input.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import { readSettings } from "./settings.ts";

/** Creates a key and answers with the whole of it. */
export const addKey: Handler = async ({ env, body }) => {
  needsEncryption(env);
  const { name, access = "write", accountIds = [], expiresAt = null } = await readSettings(env, await body());
  if (!name) throw new HttpError("name is required");
  if (connector && !accountIds.length) throw new HttpError("choose at least one account");
  return json(await store(env).addKey({ name, access, accountIds, expiresAt }), 201);
};
