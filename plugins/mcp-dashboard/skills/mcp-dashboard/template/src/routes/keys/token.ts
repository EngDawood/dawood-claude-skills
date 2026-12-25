import { HttpError, notFound } from "../../core/errors.ts";
import { needsEncryption } from "../../core/input.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";

/** The whole key, for Show and Copy. */
export const showToken: Handler = async ({ env, params }) => {
  if (!(await store(env).key(params.id))) throw notFound("API key");
  const token = await store(env).keyToken(params.id);
  if (token) return json({ token });
  throw new HttpError("this key cannot be decrypted: ENCRYPTION_KEY was changed. Regenerate it", 409);
};

/** Replaces the key; the old one stops working at once. */
export const regenerateKey: Handler = async ({ env, params }) => {
  needsEncryption(env);
  const token = await store(env).regenerateKey(params.id);
  if (!token) throw notFound("API key");
  return json({ token });
};
