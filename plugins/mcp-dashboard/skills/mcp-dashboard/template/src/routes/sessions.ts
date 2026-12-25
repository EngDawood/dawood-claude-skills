import { type Handler, json } from "../core/router.ts";
import { sessionCookie } from "../core/session.ts";
import { store } from "../env.ts";

/** Email of a session, or null for one of the admin token. */
const who = (subject: string) => (subject.startsWith("email:") ? subject.slice(6) : null);

export const listSessions: Handler = async ({ req, env }) => {
  const sessions = await store(env).sessions(sessionCookie(req) ?? "");
  return json({ sessions: sessions.map((s) => ({ ...s, subject: who(s.subject) })) });
};

export const endOtherSessions: Handler = async ({ req, env }) => {
  await store(env).endOtherSessions(sessionCookie(req) ?? "");
  return json({ ok: true });
};
