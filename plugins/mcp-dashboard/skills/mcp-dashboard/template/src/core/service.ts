// What src/service/ provides. Everything else in the worker is the same for every service.
import type { z } from "zod";
import type { Env } from "../env.ts";

export type Credentials = Record<string, string>;

/** What the public home page says. */
export interface Landing {
  /** What people get from this server, in a few words. */
  headline: string;
  /** One or two sentences: what it does and for whom. */
  text: string;
  /** Lists the tools by title. Anyone can read the page, so leave it off for a private server. */
  showTools: boolean;
}

/** One input of the "connect account" form. */
export interface Field {
  name: string;
  label: string;
  placeholder?: string;
  help?: string;
  optional?: boolean;
}

export type Check =
  /** `identity` is the service's permanent id of the account; it stops the same one being added twice. */
  | { status: "ok"; identity: string; label: string }
  /** The service refused the credentials. */
  | { status: "failed"; error: string }
  /** Timeout or outage: says nothing about the credentials. */
  | { status: "unknown"; error: string };

export interface Quota {
  label: string;
  used: number;
  limit: number;
  /** ISO date. */
  resetsAt?: string;
}

/** How the worker connects accounts of the service. */
export interface Connector {
  /** What people call one of them, e.g. "X account" or "workspace". */
  noun: string;
  /** Where to find the credentials, step by step. */
  help: string;
  fields: Field[];
  /** Cleans up what was typed; throws an HttpError that says what is wrong. */
  normalize?(credentials: Credentials): Credentials;
  check(credentials: Credentials, env: Env): Promise<Check>;
  /** What to tell the owner when an error means the credentials no longer work. */
  rejected(error: unknown): string | undefined;
  /** The account's own limits at the service, when it reports them. */
  quota?(credentials: Credentials, env: Env): Promise<Quota[]>;
}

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
  /** The change cannot be undone. */
  destructive?: boolean;
  run(args: any, context: ToolContext): Promise<unknown>;
}

/** Types `args` from `input`. */
export const defineTool = <S extends z.ZodRawShape>(
  tool: Omit<Tool, "input" | "run"> & { input: S; run(args: z.infer<z.ZodObject<S>>, context: ToolContext): Promise<unknown> }
): Tool => tool;
