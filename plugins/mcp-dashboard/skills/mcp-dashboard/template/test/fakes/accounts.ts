// Stand-in service with accounts, so the tests do not depend on the real one.
import { type Connector } from "../../src/core/connector.ts";
import { callService, UpstreamError } from "../../src/core/errors.ts";
import type { Landing } from "../../src/core/landing.ts";
export { tools } from "./tools.ts";

export const ask = async (secret: string, path: string) =>
  (await callService(`https://service.test${path}`, { headers: { authorization: secret } })).json() as Promise<any>;

export const connector: Connector = {
  noun: "account",
  help: "Any value works.",
  fields: [
    { name: "secret", label: "Secret" },
    { name: "region", label: "Region", optional: true },
  ],
  async check({ secret }) {
    try {
      const me = await ask(secret, "/me");
      return { status: "ok", identity: me.id, label: me.login };
    } catch (e) {
      const error = connector.rejected(e);
      return error ? { status: "failed", error } : { status: "unknown", error: "service down" };
    }
  },
  rejected: (e) => (e instanceof UpstreamError && e.status === 401 ? "the secret was refused" : undefined),
  quota: async () => [{ label: "Calls", used: 5, limit: 10 }],
};

export const instructions = "Test service.";
export const landing: Landing = {
  headline: "Fast & <safe>",
  text: "Test.",
  showTools: true,
  loop: { label: "Seen by", items: [{ name: "A<b>" }, { name: "Acme", logo: "/app/icon.svg" }] },
};
