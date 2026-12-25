import { expect, vi } from "vitest";
import { BROWSER } from "./client.ts";
import type { TestWorker } from "./worker.ts";

export const cookieOf = (res: { headers: { get(n: string): string | null } }) =>
  res.headers.get("set-cookie")!.split(";")[0];

export const askCode = (w: TestWorker, email = "boss@example.com", ip = "1.1.1.1") =>
  w.request("POST", "/auth/email", { email }, { ...BROWSER, "cf-connecting-ip": ip });

export const verify = (w: TestWorker, id: string, code: string) =>
  w.request("POST", "/auth/verify", { id, code }, BROWSER);

export async function lastCode(w: TestWorker) {
  await vi.waitFor(() => expect(w.mails).toHaveLength(1));
  return w.mails[0].text.match(/code is (\d{8})/)![1];
}

/** Headers of a browser that logged in with an emailed code. */
export async function loginByEmail(w: TestWorker) {
  const { id } = (await askCode(w)).json;
  return { ...BROWSER, cookie: cookieOf(await verify(w, id, await lastCode(w))) };
}

/** Headers of a browser that logged in with this admin token. */
export async function loginByToken(w: TestWorker, token: string) {
  return { ...BROWSER, cookie: cookieOf(await w.request("POST", "/auth/token", { token }, BROWSER)) };
}
