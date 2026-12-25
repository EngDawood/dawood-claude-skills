// What a key can reach.
import { afterEach, beforeEach, expect, test } from "vitest";
import { ADMIN, startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeEach(async () => void (w = await startWorker()));
afterEach(() => w.stop());

const who = async (token: string, account?: string) => {
  const { isError, text } = await w.tool("who", account ? { account } : {}, token);
  return isError ? text : JSON.parse(text).account;
};

test("a key reaches its own accounts, in its own order, and nothing else", async () => {
  const add = async (n: number) => (await w.addAccount(`a${n}`, `s-${n}`)).id;
  const [one, two, three] = [await add(1), await add(2), await add(3)];
  const { token } = await w.addKey({ name: "k", accountIds: [two, one] });
  expect([await who(token), await who(token, "A1"), await who(token, "user1")]).toEqual(["a2", "a1", "a1"]);
  for (const other of ["a3", three, "user3"]) expect(await who(token, other)).toContain(`no account "${other}"`);
  expect(JSON.parse((await w.tool("accounts_list", {}, token)).text)).toHaveLength(2);
  expect((await w.request("GET", "/api/accounts", undefined, { authorization: `Bearer ${token}` })).status).toBe(401);
  await w.request("PATCH", `/api/accounts/${two}`, { enabled: false });
  expect([await who(token), await who(token, "a2")]).toEqual(["a1", 'account "a2" is disabled in the dashboard']);
});

test("a read-only key neither sees nor runs write tools", async () => {
  const { id } = await w.addAccount("one", "s-1");
  const { token } = await w.addKey({ name: "k", access: "read", accountIds: [id] });
  const names = async (t: string) => (await w.rpc("tools/list", {}, t)).tools.map((x: any) => x.name);
  expect(await names(token)).toEqual(["accounts_list", "who", "seen"]);
  expect(await names(ADMIN)).toContain("rotate");
  expect((await w.tool("rotate", { to: "x" }, token)).isError).toBe(true);
  const res = await w.request("POST", "/v1/tools/rotate", { to: "x" }, { authorization: `Bearer ${token}` });
  expect(res.status).toBe(403);
});

test("in the URL, MCP takes an API key but never the admin token", async () => {
  const { id } = await w.addAccount("one", "s-1");
  const { token } = await w.addKey({ name: "k", accountIds: [id] });
  const refused = async (path: string) => (await w.request("POST", path, {}, { authorization: "" })).status === 401;
  expect(await refused(`/mcp?token=${token}`)).toBe(false);
  expect(await refused(`/mcp?token=${ADMIN}`)).toBe(true);
  expect(await refused(`/v1/tools/who?token=${token}`)).toBe(true);
});
