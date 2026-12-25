import { tools } from "#service";
import { HttpError, notFound } from "../core/errors.ts";
import { publicToolNames } from "../core/public-access.ts";
import { type Handler, json } from "../core/router.ts";
import { canBePublic, usesAccount } from "../core/tool-rules.ts";
import { store } from "../env.ts";

export const listToolSettings: Handler = async ({ env }) => {
  const open = await publicToolNames(env);
  const list = tools.map((t) => ({
    ...{ name: t.name, title: t.title, description: t.description, access: t.access },
    ...{ usesAccount: usesAccount(t), canBePublic: canBePublic(t), public: open.includes(t.name) },
  }));
  return json({ tools: list, publicAccess: Boolean(env.PUBLIC_LIMIT) });
};

/** Opens a tool to everyone, or closes it again. */
export const setPublic: Handler = async ({ env, params, body }) => {
  const tool = tools.find((t) => t.name === params.name);
  if (!tool) throw notFound("tool");
  const { public: open } = await body();
  if (typeof open !== "boolean") throw new HttpError('send "public": true or false');
  if (open && !canBePublic(tool))
    throw new HttpError("only tools that change nothing and use no account can be public");
  if (open && !env.PUBLIC_LIMIT) throw new HttpError("add the PUBLIC_LIMIT rate limit to wrangler.jsonc first", 503);
  await store(env).setPublicTool(tool.name, open);
  return json({ ok: true });
};
