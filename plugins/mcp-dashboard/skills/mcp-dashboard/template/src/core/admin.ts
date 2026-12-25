// The people who run the worker: ADMIN_EMAILS and ADMIN_TOKEN.
import type { Env } from "../env.ts";
import { sha256 } from "./crypto.ts";

export const MIN_ADMIN_TOKEN = 24;

export const adminEmails = (env: Env) =>
  (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const emailLoginReady = (env: Env) => Boolean(env.EMAIL && env.LOGIN_FROM && adminEmails(env).length);

/** Too short a token could be guessed, so it does not count as one. */
export const adminToken = (env: Env) => {
  const token = env.ADMIN_TOKEN?.trim();
  return token && token.length >= MIN_ADMIN_TOKEN ? token : undefined;
};

export async function isAdminToken(given: string, env: Env): Promise<boolean> {
  const expected = adminToken(env);
  // Comparing hashes, so timing says nothing about the token itself.
  return Boolean(expected) && (await sha256(given)) === (await sha256(expected!));
}
