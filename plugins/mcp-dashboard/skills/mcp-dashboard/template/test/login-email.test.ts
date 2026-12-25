import { afterEach, beforeEach, expect, test } from "vitest";
import { askCode, lastCode, loginByEmail, verify } from "./harness/login.ts";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeEach(async () => void (w = await startWorker()));
afterEach(() => w.stop());

test("a code logs in once", async () => {
  const { id } = (await askCode(w, " BOSS@example.com ")).json;
  const code = await lastCode(w);
  expect(w.mails[0]).toMatchObject({ to: "boss@example.com", subject: expect.not.stringContaining(code) });
  const login = await verify(w, id, code);
  const cookie = /^__Host-[\w-]+=[\w-]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict$/;
  expect(login.headers.get("set-cookie")).toMatch(cookie);
  expect((await verify(w, id, code)).status).toBe(401);
});

test("a session works only from the dashboard's own pages, until logout", async () => {
  const browser = await loginByEmail(w);
  const status = async (method: string, path: string, headers: object = {}) =>
    (await w.request(method, path, method === "GET" ? undefined : {}, { ...browser, ...headers })).status;
  expect(await status("GET", "/api/keys")).toBe(200);
  expect(await status("POST", "/api/keys", { origin: "https://evil.test" })).toBe(401);
  expect(await status("POST", "/api/keys", { "sec-fetch-site": "cross-site" })).toBe(401);
  expect(await status("GET", "/v1/tools")).toBe(401);
  expect(await status("POST", "/auth/logout")).toBe(200);
  expect(await status("GET", "/api/keys")).toBe(401);
});

test("an address that may not log in gets the same answer and no email", async () => {
  const stranger = await askCode(w, "stranger@example.com");
  const known = await askCode(w);
  expect([stranger.status, Object.keys(stranger.json)]).toEqual([known.status, Object.keys(known.json)]);
  await lastCode(w);
  expect(w.mails.map((m) => m.to)).toEqual(["boss@example.com"]);
});

test("guessing is limited: five tries per code, few codes per visitor and address", async () => {
  const { id } = (await askCode(w)).json;
  const code = await lastCode(w);
  const wrong = code === "00000000" ? "11111111" : "00000000";
  for (let i = 0; i < 5; i++) expect((await verify(w, id, wrong)).status).toBe(401);
  expect((await verify(w, id, code)).status).toBe(401);

  const from = async (ip: string) => (await askCode(w, "boss@example.com", ip)).status;
  expect([await from("1.1.1.1"), await from("1.1.1.1"), await from("1.1.1.1")]).toEqual([200, 200, 429]);
  expect([await from("2"), await from("2"), await from("3")]).toEqual([200, 200, 429]);
});
