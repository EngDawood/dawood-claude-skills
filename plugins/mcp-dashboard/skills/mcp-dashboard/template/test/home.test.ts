import { expect, test } from "vitest";
import { BROWSER } from "./harness/client.ts";
import { loginByToken } from "./harness/login.ts";
import { ADMIN, startWorker } from "./harness/worker.ts";

test("the home page offers both logins, or the dashboard once logged in", async () => {
  const w = await startWorker();
  await w.request("PATCH", "/api/tools/seen", { public: true });
  const { text } = await w.request("GET", "/", undefined, BROWSER);
  for (const part of [
    "Log in with email",
    "Log in with admin token",
    "<h1>Fast &amp; &lt;safe&gt;</h1>",
    ">Public<",
    "A&lt;b&gt;",
    'alt="Acme"',
  ]) {
    expect(text).toContain(part);
  }
  const inside = await w.request("GET", "/", undefined, await loginByToken(w, ADMIN));
  expect(inside.text).toContain("Open dashboard");
  expect(inside.text).not.toContain("Log in with");
  await w.stop();
});
