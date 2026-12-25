// Who is using the dashboard: a login session in a cookie, or ADMIN_TOKEN as Bearer.
import { config } from "../config.ts";
import { type Env, store } from "../env.ts";
import { adminEmails, adminToken, isAdminToken } from "./admin.ts";
import { headerToken } from "./caller.ts";
import { sha256 } from "./crypto.ts";

const COOKIE = `__Host-${config.name}`;
const SESSION_SECONDS = 7 * 24 * 60 * 60;

export const sessionCookie = (req: Request) =>
  req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];

const answer = (value: string, maxAge: number) => {
  const cookie = `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
  return Response.json({ ok: true }, { headers: { "set-cookie": cookie } });
};
export const loggedIn = (session: string) => answer(session, SESSION_SECONDS);
export const loggedOut = () => answer("", 0);

/** Browsers say where a request comes from; other sites may not act for the user. */
export const sameOrigin = (req: Request) => {
  const site = req.headers.get("sec-fetch-site");
  return site ? site === "same-origin" : req.headers.get("origin") === new URL(req.url).origin;
};

/** What a session of ADMIN_TOKEN is saved under: changes with the token. */
export const tokenSubject = async (env: Env) => `token:${await sha256(adminToken(env) ?? "")}`;

/** API keys never qualify. */
export async function isManager(req: Request, env: Env): Promise<boolean> {
  const token = headerToken(req);
  if (token) return isAdminToken(token, env);
  const cookie = sessionCookie(req);
  if (!cookie || (!["GET", "HEAD"].includes(req.method) && !sameOrigin(req))) return false;
  const subject = await store(env).sessionSubject(cookie);
  if (!subject) return false;
  // A session ends early when its email or token is no longer configured.
  if (subject.startsWith("email:")) return adminEmails(env).includes(subject.slice(6));
  return subject === (await tokenSubject(env));
}
