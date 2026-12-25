import { notFound } from "../../core/errors.ts";
import { flagOf } from "../../core/input.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import { readSettings } from "./settings.ts";

export const listKeys: Handler = async ({ env }) => json({ keys: await store(env).keys() });

export const changeKey: Handler = async ({ env, params, body }) => {
  const given = await body();
  const patch = await readSettings(env, given);
  const enabled = flagOf(given.enabled);
  const key = await store(env).patchKey(params.id, enabled === undefined ? patch : { ...patch, enabled });
  if (!key) throw notFound("API key");
  return json({ key });
};

export const removeKey: Handler = async ({ env, params }) => {
  if (!(await store(env).deleteKey(params.id))) throw notFound("API key");
  return json({ ok: true });
};
