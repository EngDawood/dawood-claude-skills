import { z } from "zod";
import { defineTool } from "../../src/core/tool.ts";
import { ask } from "./accounts.ts";

export const tools = [
  defineTool({
    ...{ name: "who", title: "Who", description: "Who the account is.", access: "read" },
    input: {},
    run: async (_args, { credentials, account }) => ({
      ...(await ask(credentials.secret, "/me")),
      account: account.name,
    }),
  }),
  defineTool({
    ...{ name: "rotate", title: "Rotate", description: "Changes the secret.", access: "write", destructive: true },
    input: { to: z.string() },
    async run({ to }, { saveCredentials }) {
      await saveCredentials({ secret: to });
      return "done";
    },
  }),
  defineTool({
    ...{ name: "seen", title: "Seen", description: "The credentials it was given.", access: "read", account: false },
    input: {},
    run: async (_args, { credentials }) => credentials,
  }),
];
