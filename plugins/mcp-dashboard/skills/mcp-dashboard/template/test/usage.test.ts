import { expect, test, vi } from "vitest";
import { startWorker } from "./harness/worker.ts";

test("usage is counted by key, account and tool", async () => {
  const w = await startWorker();
  const { id: account } = await w.addAccount("one", "s-1");
  const { id: key, token } = await w.addKey({ name: "k", accountIds: [account] });
  await w.tool("who", {}, token);
  await w.request("POST", "/v1/tools/who", {});
  await w.tool("who", { account: "nobody" }, token); // refused here, so not counted
  const usage = async (filter = "") => (await w.request("GET", `/api/usage?days=7${filter}`)).json;
  await vi.waitFor(async () => expect((await usage()).tools).toEqual([{ id: "who", ok: 2, errors: 0 }]));
  expect((await usage(`&key=${key}`)).tools).toEqual([{ id: "who", ok: 1, errors: 0 }]);
  expect((await usage(`&account=${account}`)).days).toHaveLength(7);
  await w.stop();
});

test("a service without accounts has keys and tools only", async () => {
  const w = await startWorker({ build: "no-accounts" });
  const { token } = await w.addKey({ name: "k" });
  const args = { text: "hi", account: "mine" };
  expect(JSON.parse((await w.tool("echo", args, token)).text)).toEqual(args);
  expect((await w.request("GET", "/api/accounts")).status).toBe(404);
  await w.stop();
});
