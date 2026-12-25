// Tools without an API key.
import { afterEach, beforeEach, expect, test } from "vitest";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeEach(async () => {
  w = await startWorker();
  await w.addAccount("one", "s-1");
});
afterEach(() => w.stop());

const open = (name: string, on = true) => w.request("PATCH", `/api/tools/${name}`, { public: on });
const call = async (name: string, ip = "1") =>
  w.request("POST", `/v1/tools/${name}`, {}, { authorization: "", "cf-connecting-ip": ip });

test("a public tool needs no key, gets no credentials, and closes again", async () => {
  expect((await call("seen")).status).toBe(401);
  expect((await open("seen")).status).toBe(200);
  expect((await call("seen")).json).toEqual({ result: {} });
  expect((await w.rpc("tools/list", {}, "")).tools.map((t: any) => t.name)).toEqual(["seen"]);
  expect([(await call("who")).status, (await call("accounts_list", "2")).status]).toEqual([401, 404]);
  const wrongKey = await w.request("GET", "/v1/tools", undefined, { authorization: "Bearer wrong" });
  expect(wrongKey.status).toBe(401);
  await open("seen", false);
  expect((await call("seen", "2")).status).toBe(401);
});

test("tools that use an account or change something cannot be public", async () => {
  expect([(await open("who")).status, (await open("rotate")).status]).toEqual([400, 400]);
});

test("a visitor gets only so many calls", async () => {
  await open("seen");
  const statuses = await Promise.all(Array.from({ length: 12 }, async () => (await call("seen")).status));
  expect(statuses).toContain(429);
  expect((await call("seen", "2")).status).toBe(200);
  const batch = [{ jsonrpc: "2.0", id: 1, method: "tools/list" }];
  const headers = { authorization: "", "cf-connecting-ip": "3", accept: "application/json, text/event-stream" };
  expect((await w.request("POST", "/mcp", batch, headers)).status).toBe(400);
});
