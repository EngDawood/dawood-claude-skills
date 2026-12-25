import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeEach(async () => void (w = await startWorker()));
afterEach(() => w.stop());

const add = (secret: string, name?: string) => w.request("POST", "/api/accounts", { name, credentials: { secret } });
const keys = async () => (await w.request("GET", "/api/keys")).json.keys;

test("a new account is tested, named after itself, and gets a key", async () => {
  const res = await add("s-7");
  expect(res).toMatchObject({ status: 201, json: { account: { name: "user7", status: "ok" } } });
  expect(res.text).not.toContain("s-7");
  expect(await keys()).toMatchObject([{ name: "user7", accountIds: [res.json.account.id], access: "write" }]);
  const { credentials } = (await w.request("GET", `/api/accounts/${res.json.account.id}/credentials`)).json;
  expect(credentials).toEqual({ secret: "s-7" });
});

test("refused credentials are not saved; during an outage a named account is", async () => {
  expect(await add("bad")).toMatchObject({ status: 400, json: { error: "the secret was refused" } });
  expect((await add("down")).status).toBe(400);
  expect((await add("down", "later")).json.account).toMatchObject({ status: "unknown", lastError: "service down" });
});

test("the same account cannot be added twice, even at once", async () => {
  const twice = await Promise.all([add("s-7", "a"), add("s-7", "b")]);
  expect(twice.map((r) => r.status).sort()).toEqual([201, 409]);
});

test("new credentials must belong to the same account", async () => {
  const { id } = await w.addAccount("one", "s-1");
  const replace = async (secret: string) =>
    (await w.request("PATCH", `/api/accounts/${id}`, { credentials: { secret } })).status;
  expect([await replace("new-1"), await replace("s-2"), await replace("bad")]).toEqual([200, 409, 400]);
});

test("a refused call marks the account, and a good test clears it", async () => {
  const { id } = await w.addAccount("one", "s-1");
  const good = w.state.upstream;
  w.state.upstream = () => new Response("no", { status: 401 });
  expect(await w.tool("who")).toEqual({ isError: true, text: 'account "one": the secret was refused' });
  const status = async () => (await w.request("GET", `/api/accounts/${id}`)).json.account.status;
  await vi.waitFor(async () => expect(await status()).toBe("failed"));
  w.state.upstream = good;
  await w.request("POST", `/api/accounts/${id}/test`);
  expect(await status()).toBe("ok");
});
