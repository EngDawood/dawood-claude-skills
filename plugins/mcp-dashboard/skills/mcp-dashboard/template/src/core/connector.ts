// How the worker connects accounts of a service. src/service/connector.ts provides one.
import type { Env } from "../env.ts";

export type Credentials = Record<string, string>;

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
