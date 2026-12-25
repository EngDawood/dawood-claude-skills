// Stand-in service without accounts.
import { z } from "zod";
import type { Connector } from "../../src/core/connector.ts";
import type { Landing } from "../../src/core/landing.ts";
import { defineTool } from "../../src/core/tool.ts";

export const connector: Connector | null = null;
export const tools = [
  defineTool({
    ...{ name: "echo", title: "Echo", description: "Repeats the text.", access: "read" },
    // Its own "account" argument must reach it untouched.
    input: { text: z.string(), account: z.string().optional() },
    run: async (args) => args,
  }),
];
export const instructions = "Test service.";
export const landing: Landing = {
  headline: "Test",
  text: "Test.",
  showTools: false,
  loop: { label: "", items: [] },
};
