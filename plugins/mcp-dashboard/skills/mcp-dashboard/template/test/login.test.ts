import { afterEach, describe, expect, test, vi } from "vitest";
import { ADMIN, type Options, ORIGIN, startWorker, type TestWorker } from "./worker.ts";

const running: TestWorker[] = [];
const start = async (options?: Options) => {
  const w = await startWorker(options);
  running.push(w);
  return w;
};
afterEach(async () => { await Promise.all(running.splice(0).map((w) => w.stop())); });

const BROWSER = { authorization: "", origin: ORIGIN };
const cookieOf = (res: { headers: { get(n: string): string | null } }) => res.headers.get("set-cookie")!.split(";")[0];
const ask = (w: TestWorker, email = "boss@example.com", ip = "1.1.1.1") =>
  w.request("POST", "/auth/email", { email }, { ...BROWSER, "cf-connecting-ip": ip });
const verify = (w: TestWorker, id: string, code: string) => w.request("POST", "/auth/verify", { id, code }, BROWSER);
const lastCode = async (w: TestWorker, n = 1) => {
  await vi.waitFor(() => expect(w.mails).toHaveLength(n));
  return w.mails.at(-1)!.text.match(/code is (\d{8})/)![1];
};

describe("login by email", () => {
  test("a code logs in once, and logging out ends the session", async () => {
    const w = await start();
    const { id } = (await ask(w, " BOSS@example.com ")).json;
    const code = await lastCode(w);
    expect(w.mails[0].to).toBe("boss@example.com");
    expect(w.mails[0].subject).not.toContain(code);
    const login = await verify(w, id, code);
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toMatch(/^__Host-[\w-]+=[\w-]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict$/);
    expect((await verify(w, id, code)).status).toBe(401);

    const cookie = { ...BROWSER, cookie: cookieOf(login) };
    expect((await w.request("GET", "/api/keys", undefined, cookie)).status).toBe(200);
    // Changes need the page's own origin; tools never take a session.
    expect((await w.request("POST", "/api/keys", {}, { ...cookie, origin: "https://evil.test" })).status).toBe(401);
    expect((await w.request("POST", "/api/keys", {}, { ...cookie, "sec-fetch-site": "cross-site" })).status).toBe(401);
    expect((await w.request("GET", "/v1/tools", undefined, cookie)).status).toBe(401);
    expect((await w.request("POST", "/auth/logout", undefined, cookie)).status).toBe(200);
    expect((await w.request("GET", "/api/keys", undefined, cookie)).status).toBe(401);
  });

  test("an address that may not log in gets the same answer and no email", async () => {
    const w = await start();
    const stranger = await ask(w, "stranger@example.com");
    const known = await ask(w);
    expect([stranger.status, Object.keys(stranger.json)]).toEqual([known.status, Object.keys(known.json)]);
    await lastCode(w);
    expect(w.mails.map((m) => m.to)).toEqual(["boss@example.com"]);
  });

  test("five wrong codes spend it", async () => {
    const w = await start();
    const { id } = (await ask(w)).json;
    const code = await lastCode(w);
    const wrong = code === "00000000" ? "11111111" : "00000000";
    for (let i = 0; i < 5; i++) expect((await verify(w, id, wrong)).status).toBe(401);
    expect((await verify(w, id, code)).status).toBe(401);
  });

  test("few codes can be requested, per visitor and per address", async () => {
    const w = await start();
    const from = async (ip: string) => (await ask(w, "boss@example.com", ip)).status;
    expect([await from("1"), await from("1"), await from("1"), await from("1")]).toEqual([200, 200, 200, 429]);
    expect([await from("2"), await from("2"), await from("3")]).toEqual([200, 200, 429]);
    expect((await ask(w, "second@example.com", "4")).status).toBe(200);
  });

  test("removing an address from ADMIN_EMAILS ends its sessions", async () => {
    const { mkdtempSync, rmSync } = await import("node:fs");
    const persist = mkdtempSync("dist/persist-");
    try {
      const first = await startWorker({ persist });
      const { id } = (await ask(first)).json;
      const cookie = { ...BROWSER, cookie: cookieOf(await verify(first, id, await lastCode(first))) };
      await first.stop();
      const second = await startWorker({ persist, bindings: { ADMIN_EMAILS: "second@example.com" } });
      expect((await second.request("GET", "/api/keys", undefined, cookie)).status).toBe(401);
      await second.stop();
    } finally {
      rmSync(persist, { recursive: true, force: true });
    }
  });
});

describe("home page", () => {
  test("offers both logins, and the dashboard once logged in", async () => {
    const w = await start();
    const home = await w.request("GET", "/", undefined, BROWSER);
    expect(home.status).toBe(200);
    expect(home.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(home.text).toContain('href="/app/">Log in with email<');
    expect(home.text).toContain('href="/app/?login=token">Log in with admin token<');
    expect(home.text).toContain("<h1>Fast &amp; &lt;safe&gt;</h1>");
    expect(home.text).toContain("<h3>Who</h3>");
    const cookie = cookieOf(await w.request("POST", "/auth/token", { token: ADMIN }, BROWSER));
    const inside = (await w.request("GET", "/", undefined, { ...BROWSER, cookie })).text;
    expect(inside).toContain("Open dashboard");
    expect(inside).not.toContain("Log in with");
  });

  test("offers only what is set up, and hides the tools when told to", async () => {
    const w = await start({ build: "no-accounts", bindings: { ADMIN_EMAILS: "" } });
    const { text } = await w.request("GET", "/", undefined, BROWSER);
    expect(text).not.toContain("Log in with email");
    expect(text).not.toContain("What it can do");
  });
});

describe("login by token", () => {
  test("works without email, and other devices can be logged out", async () => {
    const w = await start({ bindings: { ADMIN_EMAILS: "" } });
    expect((await w.request("GET", "/auth/session", undefined, BROWSER)).json).toMatchObject({ loggedIn: false, emailLogin: false, problems: [] });
    expect((await ask(w)).status).toBe(501);
    expect((await w.request("POST", "/auth/token", { token: "wrong" }, BROWSER)).status).toBe(401);
    const login = async () => ({ ...BROWSER, cookie: cookieOf(await w.request("POST", "/auth/token", { token: ADMIN }, BROWSER)) });
    const [one, two] = [await login(), await login()];
    expect((await w.request("GET", "/api/sessions", undefined, two)).json.sessions).toHaveLength(2);
    await w.request("DELETE", "/api/sessions", undefined, two);
    expect((await w.request("GET", "/api/keys", undefined, one)).status).toBe(401);
    expect((await w.request("GET", "/api/keys", undefined, two)).status).toBe(200);
  });

  test("a short ADMIN_TOKEN is not accepted", async () => {
    const w = await start({ bindings: { ADMIN_TOKEN: "short" } });
    expect((await w.request("GET", "/api/keys", undefined, { authorization: "Bearer short" })).status).toBe(401);
    expect((await w.request("GET", "/auth/session", undefined, BROWSER)).json.problems).toEqual([expect.stringContaining("ADMIN_TOKEN")]);
  });
});
