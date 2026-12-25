// EXAMPLE: replace with tests of your own tools. `state.upstream` answers for the service.
import { afterAll, beforeAll, expect, test } from "vitest";
import { startWorker, type TestWorker } from "./harness/worker.ts";

let w: TestWorker;
beforeAll(async () => {
  w = await startWorker({ build: "real" });
});
afterAll(() => w.stop());

test("dns_lookup returns the records", async () => {
  w.state.upstream = (req) => {
    expect(req.url).toBe("https://cloudflare-dns.com/dns-query?name=example.com&type=A");
    return Response.json({ Answer: [{ data: "192.0.2.1", TTL: 60 }] });
  };
  expect(await w.tool("dns_lookup", { host: "example.com" })).toEqual({
    isError: false,
    text: JSON.stringify([{ value: "192.0.2.1", ttl: 60 }], null, 2),
  });
});
