import { mkdtempSync, rmSync } from "node:fs";
import { afterEach, expect, test } from "vitest";
import { BROWSER } from "./harness/client.ts";
import { loginByEmail, loginByToken } from "./harness/login.ts";
import { ADMIN, type Options, startWorker, type TestWorker } from "./harness/worker.ts";

const running: TestWorker[] = [];
const start = async (options?: Options) => {
  running.push(await startWorker(options));
  return running.at(-1)!;
};
afterEach(async () => void (await Promise.all(running.splice(0).map((w) => w.stop()))));

test("the admin token works without email, and other browsers can be logged out", async () => {
  const w = await start({ bindings: { ADMIN_EMAILS: "" } });
  const session = await w.request("GET", "/auth/session", undefined, BROWSER);
  expect(session.json).toMatchObject({ loggedIn: false, emailLogin: false, problems: [] });
  expect((await w.request("POST", "/auth/token", { token: "wrong" }, BROWSER)).status).toBe(401);
  const [one, two] = [await loginByToken(w, ADMIN), await loginByToken(w, ADMIN)];
  await w.request("DELETE", "/api/sessions", undefined, two);
  const status = async (browser: object) => (await w.request("GET", "/api/keys", undefined, { ...browser })).status;
  expect([await status(one), await status(two)]).toEqual([401, 200]);
});

test("a short admin token is not accepted", async () => {
  const w = await start({ bindings: { ADMIN_TOKEN: "short" } });
  expect((await w.request("GET", "/api/keys", undefined, { authorization: "Bearer short" })).status).toBe(401);
});

test("removing an address from ADMIN_EMAILS ends its sessions", async () => {
  const persist = mkdtempSync("dist/persist-");
  const before = await startWorker({ persist });
  const browser = await loginByEmail(before);
  await before.stop();
  const after = await startWorker({ persist, bindings: { ADMIN_EMAILS: "second@example.com" } });
  expect((await after.request("GET", "/api/keys", undefined, browser)).status).toBe(401);
  await after.stop();
  rmSync(persist, { recursive: true, force: true });
});
