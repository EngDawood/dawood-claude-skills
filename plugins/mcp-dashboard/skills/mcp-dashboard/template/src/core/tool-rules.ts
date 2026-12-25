// What a tool takes, and who may use it.
import { connector, tools } from "#service";
import { z } from "zod";
import type { Caller } from "./caller.ts";
import type { Tool } from "./tool.ts";

const account = z.string().optional().describe("Account name from accounts_list; omit for the default account");

export const usesAccount = (tool: Tool) => Boolean(connector) && tool.account !== false;

/** The tool's own arguments, plus `account` when it uses one. */
export const inputOf = (tool: Tool): z.ZodRawShape => (usesAccount(tool) ? { ...tool.input, account } : tool.input);

/** Tools the owner may open to everyone: they change nothing and act as nobody. */
export const canBePublic = (tool: Tool) => tool.access === "read" && !usesAccount(tool);

export const allowedTools = (caller: Caller) =>
  tools.filter(
    (t) =>
      (t.access === "read" || caller.access === "write") &&
      (!caller.publicTools || caller.publicTools.includes(t.name)),
  );
