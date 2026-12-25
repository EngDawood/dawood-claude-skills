import { adminEmails } from "../../core/admin.ts";
import { HttpError } from "../../core/errors.ts";
import type { Handler } from "../../core/router.ts";
import { loggedIn } from "../../core/session.ts";
import { store } from "../../env.ts";

/** Logs in with an emailed code. */
export const verifyCode: Handler = async ({ env, body }) => {
  const { id, code } = await body();
  const email = await store(env).finishLogin(String(id ?? ""), String(code ?? "").replace(/\s/g, ""));
  if (!email || !adminEmails(env).includes(email)) throw new HttpError("wrong or expired code", 401);
  return loggedIn(await store(env).createSession(`email:${email}`));
};
