// Stand-in service with accounts, so the tests of core/ do not depend on the real one.
import { z } from "zod";
import { callService, UpstreamError } from "../src/core/errors.ts";
import { type Connector, defineTool, type Landing } from "../src/core/service.ts";

const ask = async (secret: string, path: string) =>
  (await callService(`https://service.test${path}`, { headers: { authorization: secret } })).json() as Promise<any>;

export const connector: Connector = {
  noun: "account",
  help: "Any value works.",
  fields: [{ name: "secret", label: "Secret" }, { name: "region", label: "Region", optional: true }],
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

export const tools = [
  defineTool({
    name: "who", title: "Who", description: "Who the account is.", input: {}, access: "read",
    run: async (_args, { credentials, account }) => ({ ...(await ask(credentials.secret, "/me")), account: account.name }),
  }),
  defineTool({
    name: "rotate", title: "Rotate", description: "Changes the secret.", input: { to: z.string() }, access: "write", destructive: true,
    run: async ({ to }, { saveCredentials }) => { await saveCredentials({ secret: to }); return "done"; },
  }),
];

export const instructions = "Test service.";
export const landing: Landing = { headline: "Fast & <safe>", text: "Test.", showTools: true };
