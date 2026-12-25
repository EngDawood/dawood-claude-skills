import { config } from "../../config.ts";
import { adminToken, emailLoginReady, MIN_ADMIN_TOKEN } from "../../core/admin.ts";
import { type Handler, json } from "../../core/router.ts";
import { isManager } from "../../core/session.ts";

/** Whether this browser is logged in, and what the login page can offer. */
export const sessionState: Handler = async ({ req, env }) => {
  const problems = [
    !adminToken(env) && `ADMIN_TOKEN is missing or shorter than ${MIN_ADMIN_TOKEN} characters`,
    !env.ENCRYPTION_KEY && "ENCRYPTION_KEY is missing",
  ].filter(Boolean);
  const loggedIn = await isManager(req, env);
  return json({ loggedIn, title: config.title, emailLogin: emailLoginReady(env), problems });
};
