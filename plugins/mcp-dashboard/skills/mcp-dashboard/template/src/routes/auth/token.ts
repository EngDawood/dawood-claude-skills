import { isAdminToken } from "../../core/admin.ts";
import { HttpError } from "../../core/errors.ts";
import type { Handler } from "../../core/router.ts";
import { loggedIn, tokenSubject } from "../../core/session.ts";
import { store } from "../../env.ts";

/** Logs in with ADMIN_TOKEN. */
export const loginWithToken: Handler = async ({ env, body }) => {
  const token = String((await body()).token ?? "").trim();
  if (!(await isAdminToken(token, env))) throw new HttpError("wrong token", 401);
  return loggedIn(await store(env).createSession(await tokenSubject(env)));
};
