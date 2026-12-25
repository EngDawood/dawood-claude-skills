import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
let account: string;
let key: { id: string; token: string };
beforeEach(async () => {
  w = await startWorker();
  account = (await w.addAccount("one", "s-1")).id;
  key = await w.addKey({ name: "k", accountIds: [account] });
});
afterEach(() => w.stop());

const works = async (token: string) =>
  (await w.request("GET", "/v1/tools", undefined, { authorization: `Bearer ${token}` })).status === 200;
const change = (patch: object) => w.request("PATCH", `/api/keys/${key.id}`, patch);

test("disable, regenerate, delete", async () => {
  await change({ enabled: false });
  expect(await works(key.token)).toBe(false);
  await change({ enabled: true });
  const { token } = (await w.request("POST", `/api/keys/${key.id}/regenerate`)).json;
  expect([await works(key.token), await works(token)]).toEqual([false, true]);
  await w.request("DELETE", `/api/keys/${key.id}`);
  expect(await works(token)).toBe(false);
});

test("a key expires, and can be given more time", async () => {
  expect((await change({ expiresAt: "2020-01-01" })).status).toBe(400);
  await change({ expiresAt: new Date(Date.now() + 1000).toISOString() });
  await vi.waitFor(async () => expect(await works(key.token)).toBe(false), 5000);
  await change({ expiresAt: null });
  expect(await works(key.token)).toBe(true);
});

test("lists hold no full key, and nothing is stored without ENCRYPTION_KEY", async () => {
  expect((await w.request("GET", "/api/keys")).text).not.toContain(key.token);
  const bare = await startWorker({ build: "no-accounts", bindings: { ENCRYPTION_KEY: "" } });
  expect((await bare.request("POST", "/api/keys", { name: "k" })).status).toBe(503);
  await bare.stop();
});

test("deleting an account removes the keys that had only it", async () => {
  const two = (await w.addAccount("two", "s-2")).id;
  await w.addKey({ name: "both", accountIds: [account, two] });
  await w.request("DELETE", `/api/accounts/${account}`);
  const { keys } = (await w.request("GET", "/api/keys")).json;
  expect(keys.map((k: any) => [k.name, k.accountIds])).toEqual([
    ["two", [two]],
    ["both", [two]],
  ]);
});
