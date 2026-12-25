import type { Handler } from "../../core/router.ts";
import { loggedOut, sessionCookie } from "../../core/session.ts";
import { store } from "../../env.ts";

export const logout: Handler = async ({ req, env }) => {
  const cookie = sessionCookie(req);
  if (cookie) await store(env).endSession(cookie);
  return loggedOut();
};
