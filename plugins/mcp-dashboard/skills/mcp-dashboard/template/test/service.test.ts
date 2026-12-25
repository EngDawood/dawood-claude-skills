// EXAMPLE: replace with tests of your own connector and tools. `state.upstream` answers for the service.
import { afterAll, beforeAll, expect, test } from "vitest";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeAll(async () => {
  w = await startWorker({ build: "real" });
  w.state.upstream = async (req) => {
    const key = req.headers.get("authorization");
    if (key && key !== "Bearer good") return new Response("{}", { status: 401 });
    const { pathname } = new URL(req.url);
    if (pathname === "/user") return Response.json({ id: 7, login: "octocat" });
    if (pathname === "/rate_limit")
      return Response.json({
        resources: { core: { used: 12, limit: 5000, reset: 1 }, search: { used: 0, limit: 30, reset: 1 } },
      });
    if (pathname === "/user/repos")
      return Response.json([
        { full_name: "octocat/hello", description: "Hi", language: "C", open_issues_count: 2, private: false },
      ]);
    if (pathname === "/repos/octocat/hello/issues")
      return Response.json({ number: 3, html_url: "https://github.com/octocat/hello/issues/3" });
    return new Response("not found", { status: 404 });
  };
});
afterAll(() => w.stop());

test("an account connects with its token, and a bad token is refused", async () => {
  const add = (token: string) => w.request("POST", "/api/accounts", { credentials: { token } });
  expect((await add("bad")).json.error).toContain("GitHub rejected this token");
  const { account } = (await add("good")).json;
  expect(account).toMatchObject({ name: "octocat", identity: "7", status: "ok" });
  expect((await w.request("GET", `/api/accounts/${account.id}/quota`)).json.quota[0]).toMatchObject({
    used: 12,
    limit: 5000,
  });
});

test("the tools call GitHub", async () => {
  expect(JSON.parse((await w.tool("repos_list")).text)).toEqual([
    { name: "octocat/hello", description: "Hi", language: "C", openIssues: 2 },
  ]);
  expect(JSON.parse((await w.tool("issue_create", { repo: "octocat/hello", title: "Bug" })).text)).toMatchObject({
    number: 3,
  });
  expect(await w.tool("issue_create", { repo: "octocat/none", title: "Bug" })).toMatchObject({
    isError: true,
    text: expect.stringContaining("404"),
  });
});
