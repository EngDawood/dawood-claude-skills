import { adminEmails, emailLoginReady } from "../../core/admin.ts";
import { HttpError } from "../../core/errors.ts";
import { sendCode } from "../../core/login-email.ts";
import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";

/** Emails a login code. */
export const requestCode: Handler = async ({ req, env, ctx, body }) => {
  if (!emailLoginReady(env)) throw new HttpError("email login is not set up", 501);
  const email = String((await body()).email ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new HttpError("enter an email address");
  const login = await store(env).startLogin(email, req.headers.get("cf-connecting-ip") ?? "local");
  if (!login) throw new HttpError("too many codes requested; try again later", 429);
  // The answer is the same, and as fast, for an address that may not log in.
  if (adminEmails(env).includes(email)) ctx.waitUntil(sendCode(env, email, login.code));
  return json({ id: login.id });
};
