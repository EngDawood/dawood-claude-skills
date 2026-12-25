import { z } from "zod";
import { type Connector, defineTool, type Landing } from "../src/core/service.ts";

export const connector: Connector | null = null;
export const tools = [
  defineTool({
    // Its own "account" argument must reach it untouched.
    name: "echo", title: "Echo", description: "Repeats the text.", input: { text: z.string(), account: z.string().optional() }, access: "read",
    run: async (args) => args,
  }),
];
export const instructions = "Test service.";
export const landing: Landing = { headline: "Test", text: "Test.", showTools: false };
