// What one tool of the service looks like. src/service/tools/ holds them.
import type { z } from "zod";
import type { Env } from "../env.ts";
import type { Credentials } from "./connector.ts";

export interface ToolContext {
  env: Env;
  ctx: ExecutionContext;
  /** The chosen account; an empty name and no credentials for a service without accounts. */
  account: { id: string; name: string; label: string | null };
  credentials: Credentials;
  /** Stores credentials the service has rotated, such as a refreshed token. */
  saveCredentials(credentials: Credentials): Promise<void>;
}

export interface Tool {
  name: string;
  title: string;
  /** For the model: what it does, what it returns, when to prefer another tool. */
  description: string;
  input: z.ZodRawShape;
  /** Read-only API keys neither see nor run "write" tools. */
  access: "read" | "write";
  /**
   * false: works without an account, so it gets no credentials. Such a tool can be
   * opened to everyone in the dashboard when its access is "read".
   */
  account?: false;
  /** The change cannot be undone. */
  destructive?: boolean;
  run(args: any, context: ToolContext): Promise<unknown>;
}

/** Types `args` from `input`. */
export const defineTool = <S extends z.ZodRawShape>(
  tool: Omit<Tool, "input" | "run"> & {
    input: S;
    run(args: z.infer<z.ZodObject<S>>, context: ToolContext): Promise<unknown>;
  },
): Tool => tool;
