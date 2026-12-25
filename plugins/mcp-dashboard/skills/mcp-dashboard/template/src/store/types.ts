import type { Credentials } from "../core/connector.ts";

export type Access = "read" | "write";
export type AccountStatus = "unknown" | "ok" | "failed";
/** The value another account already has. */
export type Taken = "name" | "identity";
export type Count = { ok: number; errors: number };
export type Requests = { requests30d: number; errors30d: number };

/** `label` is its name at the service, `identity` its permanent id there. */
export type AccountInfo = { name: string; label: string | null; identity: string | null };
export type Health = { status: AccountStatus; lastError: string | null };
export type Account = AccountInfo &
  Health &
  Requests & { id: string; enabled: boolean; checkedAt: string | null; createdAt: string };
export type NewAccount = AccountInfo & Health & { credentials: Credentials };
export type AccountPatch = Partial<NewAccount & { enabled: boolean }>;

export interface KeySettings {
  name: string;
  access: Access;
  /** The first enabled one is the key's default account. */
  accountIds: string[];
  expiresAt: string | null;
}
export interface ApiKey extends KeySettings, Requests {
  id: string;
  /** Masked: only `keyToken` gives the whole key. */
  token: string;
  enabled: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface UsageEvent {
  keyId: string;
  accountId: string;
  tool: string;
  ok: boolean;
  /** Set when the call showed whether the service still accepts the account's credentials. */
  session?: { ok: true } | { ok: false; error: string };
}
export type CountOf = Count & { id: string };
export interface Usage {
  days: (Count & { day: string })[];
  tools: CountOf[];
  keys: CountOf[];
  accounts: CountOf[];
}
