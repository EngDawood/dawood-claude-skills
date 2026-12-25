// Accounts, API keys, and which accounts a key reaches.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ADMIN, startWorker, type TestWorker } from "./worker.ts";

let w: TestWorker;
beforeEach(async () => { w = await startWorker(); });
afterEach(() => w.stop());

const keys = async () => (await w.request("GET", "/api/keys")).json.keys;
const accounts = async () => (await w.request("GET", "/api/accounts")).json.accounts;
const who = async (token: string, account?: string) => {
  const { isError, text } = await w.tool("who", account ? { account } : {}, token);
  return isError ? text : JSON.parse(text).account;
};

describe("accounts", () => {
  test("a new account is tested, named after itself, and gets a key", async () => {
    const res = await w.request("POST", "/api/accounts", { credentials: { secret: "s-7" } });
    expect(res).toMatchObject({ status: 201, json: { account: { name: "user7", label: "user7", status: "ok" } } });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.text).not.toContain("s-7");
    expect(await keys()).toMatchObject([{ name: "user7", accountIds: [res.json.account.id], access: "write" }]);
    expect((await w.request("GET", `/api/accounts/${res.json.account.id}/credentials`)).json).toEqual({ credentials: { secret: "s-7" } });
    expect((await w.request("GET", `/api/accounts/${res.json.account.id}/quota`)).json.quota).toHaveLength(1);
  });

  test("refused credentials are not saved; during an outage a named account is", async () => {
    expect(await w.request("POST", "/api/accounts", { credentials: {} })).toMatchObject({ status: 400, json: { error: "Secret is required" } });
    expect(await w.request("POST", "/api/accounts", { credentials: { secret: "bad" } })).toMatchObject({ status: 400, json: { error: "the secret was refused" } });
    expect(await w.request("POST", "/api/accounts", { credentials: { secret: "down" } })).toMatchObject({ status: 400 });
    expect(await w.addAccount("later", "down")).toMatchObject({ status: "unknown", lastError: "service down" });
  });

  test("the same account or name cannot be added twice, even at once", async () => {
    const add = (name: string, secret: string) => w.request("POST", "/api/accounts", { name, credentials: { secret } });
    const twice = await Promise.all([add("a", "s-7"), add("b", "s-7")]);
    expect(twice.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await add((await accounts())[0].name.toUpperCase(), "s-8")).status).toBe(409);
  });

  test("new credentials must belong to the same account", async () => {
    const { id } = await w.addAccount("one", "s-1");
    const path = `/api/accounts/${id}`;
    expect((await w.request("PATCH", path, { credentials: { secret: "new-1" } })).status).toBe(200);
    expect((await w.request("PATCH", path, { credentials: { secret: "s-2" } })).status).toBe(409);
    expect((await w.request("PATCH", path, { credentials: { secret: "bad" } })).status).toBe(400);
    expect((await w.request("PATCH", path, {})).status).toBe(400);
    expect((await w.request("GET", `${path}/credentials`)).json.credentials).toEqual({ secret: "new-1" });
  });

  test("a call the service refuses marks the account, and a good one clears it", async () => {
    const { id } = await w.addAccount("one", "s-1");
    const good = w.state.upstream;
    w.state.upstream = () => new Response("no", { status: 401 });
    expect(await w.tool("who")).toEqual({ isError: true, text: 'account "one": the secret was refused' });
    await vi.waitFor(async () => expect(await accounts()).toMatchObject([{ status: "failed", errors30d: 1 }]));
    w.state.upstream = good;
    expect((await w.request("POST", `/api/accounts/${id}/test`)).json.account).toMatchObject({ status: "ok", lastError: null });
  });

  test("a tool can store rotated credentials", async () => {
    const { id } = await w.addAccount("one", "s-1");
    expect((await w.tool("rotate", { to: "next-1" })).text).toBe("done");
    expect((await w.request("GET", `/api/accounts/${id}/credentials`)).json.credentials).toEqual({ secret: "next-1" });
  });

  test("deleting an account removes the keys that had only it", async () => {
    const [one, two] = [await w.addAccount("one", "s-1"), await w.addAccount("two", "s-2")];
    await w.addKey({ name: "both", accountIds: [one.id, two.id] });
    await w.request("DELETE", `/api/accounts/${one.id}`);
    expect((await keys()).map((k: any) => [k.name, k.accountIds])).toEqual([["two", [two.id]], ["both", [two.id]]]);
  });
});

describe("API keys", () => {
  test("a key reaches its own accounts, in its own order, and nothing else", async () => {
    const [one, two, three] = [await w.addAccount("one", "s-1"), await w.addAccount("two", "s-2"), await w.addAccount("three", "s-3")];
    const { id, token } = await w.addKey({ name: "k", accountIds: [two.id, one.id] });
    expect((await w.request("GET", `/api/keys/${id}/token`)).json.token).toBe(token);
    expect(JSON.stringify(await keys())).not.toContain(token);
    expect([await who(token), await who(token, "ONE"), await who(token, one.id), await who(token, "user1")]).toEqual(["two", "one", "one", "one"]);
    for (const other of ["three", three.id, "user3"]) expect(await who(token, other)).toContain(`no account "${other}"`);
    expect(JSON.parse((await w.tool("accounts_list", {}, token)).text).map((a: any) => a.name)).toEqual(["two", "one"]);
    expect((await w.request("GET", "/api/accounts", undefined, { authorization: `Bearer ${token}` })).status).toBe(401);

    await w.request("PATCH", `/api/accounts/${two.id}`, { enabled: false });
    expect([await who(token), await who(token, "two")]).toEqual(["one", 'account "two" is disabled in the dashboard']);
    await w.request("PATCH", `/api/keys/${id}`, { accountIds: [three.id] });
    expect(await who(token)).toBe("three");
  });

  test("a read-only key neither sees nor runs write tools", async () => {
    const { id: account } = await w.addAccount("one", "s-1");
    const { token } = await w.addKey({ name: "k", access: "read", accountIds: [account] });
    const names = async (t: string) => (await w.rpc("tools/list", {}, t)).tools.map((x: any) => x.name);
    expect([await names(token), await names(ADMIN)]).toEqual([["accounts_list", "who"], ["accounts_list", "who", "rotate"]]);
    expect((await w.tool("rotate", { to: "x" }, token)).isError).toBe(true);
    expect((await w.request("POST", "/v1/tools/rotate", { to: "x" }, { authorization: `Bearer ${token}` })).status).toBe(403);
  });

  test("disable, regenerate, expire, delete", async () => {
    const { id: account } = await w.addAccount("one", "s-1");
    const soon = new Date(Date.now() + 1500).toISOString();
    const { id, token } = await w.addKey({ name: "k", accountIds: [account] });
    const status = async (t: string) => (await w.request("GET", "/v1/tools", undefined, { authorization: `Bearer ${t}` })).status;
    expect(await status(token)).toBe(200);
    await w.request("PATCH", `/api/keys/${id}`, { enabled: false });
    expect(await status(token)).toBe(401);
    await w.request("PATCH", `/api/keys/${id}`, { enabled: true });
    const fresh = (await w.request("POST", `/api/keys/${id}/regenerate`)).json.token;
    expect([await status(token), await status(fresh)]).toEqual([401, 200]);
    expect((await w.request("PATCH", `/api/keys/${id}`, { expiresAt: "2020-01-01" })).status).toBe(400);
    await w.request("PATCH", `/api/keys/${id}`, { expiresAt: soon });
    await vi.waitFor(async () => expect(await status(fresh)).toBe(401), 5000);
    await w.request("PATCH", `/api/keys/${id}`, { expiresAt: null });
    expect(await status(fresh)).toBe(200);
    expect((await w.request("DELETE", `/api/keys/${id}`)).status).toBe(200);
    expect(await status(fresh)).toBe(401);
  });

  test("a key needs a name and existing accounts", async () => {
    const add = async (body: object) => (await w.request("POST", "/api/keys", body)).status;
    expect([await add({ accountIds: ["x"] }), await add({ name: "k" }), await add({ name: "k", accountIds: ["x"] })]).toEqual([404, 400, 404]);
  });

  test("in the URL, MCP takes an API key but never the admin token", async () => {
    const { id: account } = await w.addAccount("one", "s-1");
    const { token } = await w.addKey({ name: "k", accountIds: [account] });
    const status = async (path: string) => (await w.request("POST", path, {}, { authorization: "" })).status;
    expect([await status(`/mcp?token=${token}`) === 401, await status(`/mcp?token=${ADMIN}`), await status(`/v1/tools/who?token=${token}`)]).toEqual([false, 401, 401]);
  });
});

test("usage is counted by key, account and tool", async () => {
  const { id: account } = await w.addAccount("one", "s-1");
  const { id: key, token } = await w.addKey({ name: "k", accountIds: [account] });
  await w.tool("who", {}, token);
  expect((await w.request("POST", "/v1/tools/who", {})).json.result.id).toBe("1");
  await w.tool("who", { account: "nobody" }, token); // refused here, so not counted
  await vi.waitFor(async () => {
    const usage = async (q = "") => (await w.request("GET", `/api/usage?days=7${q}`)).json;
    expect((await usage()).tools).toEqual([{ id: "who", ok: 2, errors: 0 }]);
    expect((await usage(`&key=${key}`)).tools).toEqual([{ id: "who", ok: 1, errors: 0 }]);
    expect((await usage()).keys.map((k: any) => k.id).sort()).toEqual(["admin", key].sort());
    expect((await usage(`&account=${account}`)).days).toHaveLength(7);
  });
});

test("nothing is stored without ENCRYPTION_KEY", async () => {
  const bare = await startWorker({ bindings: { ENCRYPTION_KEY: "" } });
  expect((await bare.request("POST", "/api/accounts", { name: "a", credentials: { secret: "s-1" } })).status).toBe(503);
  await bare.stop();
});

test("a service without accounts has keys and usage only", async () => {
  const plain = await startWorker({ build: "no-accounts" });
  const { token } = await plain.addKey({ name: "k" });
  expect((await plain.tool("echo", { text: "hi", account: "mine" }, token)).text).toBe(JSON.stringify({ text: "hi", account: "mine" }, null, 2));
  expect((await plain.request("POST", "/v1/tools/echo", {})).status).toBe(400);
  expect((await plain.request("GET", "/api/accounts")).status).toBe(404);
  expect((await plain.request("GET", "/api/meta")).json.connector).toBeNull();
  await plain.stop();
});
