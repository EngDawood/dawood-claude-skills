import { emailLoginReady } from "../core/admin.ts";
import { publicToolNames } from "../core/public-access.ts";
import type { Handler } from "../core/router.ts";
import { isManager } from "../core/session.ts";
import { homePage } from "../home/page.ts";

const CSP = [
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:",
  "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
].join("; ");

const headers = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store", // differs once logged in
  "content-security-policy": CSP,
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

/** The public home page, with the login buttons. */
export const home: Handler = async ({ req, env }) => {
  const [loggedIn, publicTools] = await Promise.all([isManager(req, env), publicToolNames(env)]);
  const { origin } = new URL(req.url);
  return new Response(homePage({ origin, loggedIn, emailLogin: emailLoginReady(env), publicTools }), { headers });
};
