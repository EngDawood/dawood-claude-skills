import { type Handler, json } from "../core/router.ts";
import { store } from "../env.ts";
import { USAGE_DAYS } from "../store/usage.ts";

/** Counts for ?days=, of one ?key= or ?account= if given. */
export const usage: Handler = async ({ req, env }) => {
  const query = new URL(req.url).searchParams;
  const days = Math.min(Math.max(Math.trunc(Number(query.get("days"))) || 30, 1), USAGE_DAYS);
  return json(await store(env).usage(days, query.get("key") || null, query.get("account") || null));
};
