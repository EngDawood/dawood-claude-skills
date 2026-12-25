// All state of the worker, in one SQLite Durable Object: accounts, API keys,
// usage counts, logins. One object keeps every change atomic, which login
// limits and usage counters need.
// RPC drops error classes, so methods return null or a word instead of throwing.
import { DurableObject } from "cloudflare:workers";
import { config } from "../config.ts";
import type { Env } from "../env.ts";
import { randomCode, randomToken, sha256, Vault } from "./crypto.ts";
import type { Credentials } from "./service.ts";

export type Access = "read" | "write";
export type AccountStatus = "unknown" | "ok" | "failed";

export interface Account {
  id: string;
  name: string;
  /** Name of the account at the service. */
  label: string | null;
  identity: string | null;
  enabled: boolean;
  status: AccountStatus;
  lastError: string | null;
  checkedAt: string | null;
  createdAt: string;
  requests30d: number;
  errors30d: number;
}

export interface ApiKey {
  id: string;
  name: string;
  /** Masked: only `keyToken` gives the whole key. */
  token: string;
  enabled: boolean;
  access: Access;
  /** The first enabled one is the key's default account. */
  accountIds: string[];
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  requests30d: number;
  errors30d: number;
}

export interface KeySettings {
  name: string;
  access: Access;
  accountIds: string[];
  expiresAt: string | null;
}

export interface AccountPatch {
  name?: string;
  enabled?: boolean;
  credentials?: Credentials;
  identity?: string;
  label?: string;
  status?: AccountStatus;
  lastError?: string | null;
}

export interface UsageEvent {
  keyId: string;
  accountId: string;
  tool: string;
  ok: boolean;
  /** Set when the call showed whether the service still accepts the account's credentials. */
  session?: { ok: true } | { ok: false; error: string };
}

export interface Count { ok: number; errors: number }
export interface Usage {
  days: (Count & { day: string })[];
  tools: (Count & { id: string })[];
  keys: (Count & { id: string })[];
  accounts: (Count & { id: string })[];
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CODE_TTL = 10 * MINUTE;
const CODE_ATTEMPTS = 5;
const CODES_PER_EMAIL = 5; // per hour
const CODES_PER_IP = 3; // per CODE_TTL
const CODES_IN_TOTAL = 200; // per hour
const SESSION_TTL = 7 * DAY;
export const USAGE_DAYS = 90;

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const now = () => new Date().toISOString();

export class Store extends DurableObject<Env> {
  private prunedOn = "";
  // Awaiting crypto lets other requests in, so seal before a write and open after
  // a read; never in the middle of a read-change-write.
  private vault: Vault;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.vault = new Vault(env.ENCRYPTION_KEY);
    this.run(`CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, label TEXT, identity TEXT UNIQUE,
      credentials TEXT NOT NULL, enabled INTEGER NOT NULL, status TEXT NOT NULL, last_error TEXT,
      checked_at TEXT, created_at TEXT NOT NULL)`);
    this.run(`CREATE TABLE IF NOT EXISTS keys (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, token TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
      masked TEXT NOT NULL, enabled INTEGER NOT NULL, access TEXT NOT NULL, expires_at TEXT,
      created_at TEXT NOT NULL, last_used_at TEXT)`);
    this.run(`CREATE TABLE IF NOT EXISTS key_accounts (
      key_id TEXT NOT NULL, account_id TEXT NOT NULL, position INTEGER NOT NULL,
      PRIMARY KEY (key_id, account_id))`);
    this.run(`CREATE TABLE IF NOT EXISTS usage (
      day TEXT NOT NULL, key_id TEXT NOT NULL, account_id TEXT NOT NULL, tool TEXT NOT NULL,
      ok INTEGER NOT NULL, errors INTEGER NOT NULL,
      PRIMARY KEY (day, key_id, account_id, tool))`);
    this.run(`CREATE TABLE IF NOT EXISTS login_codes (
      id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, email TEXT NOT NULL, ip TEXT NOT NULL,
      attempts INTEGER NOT NULL, created_at INTEGER NOT NULL)`);
    this.run(`CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, subject TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`);
  }

  private run(sql: string, ...args: (string | number | null)[]): any[] {
    return this.ctx.storage.sql.exec(sql, ...args).toArray();
  }

  /** Requests and errors of the last 30 days, by the ids in `column`. */
  private recent(column: "key_id" | "account_id"): Map<string, Count> {
    const rows = this.run(
      `SELECT ${column} AS id, SUM(ok) AS ok, SUM(errors) AS errors FROM usage WHERE day >= ? GROUP BY ${column}`,
      dayOf(Date.now() - 29 * DAY)
    );
    return new Map(rows.map((r) => [r.id, r]));
  }

  // ---- accounts ----

  accounts(): Account[] {
    const usage = this.recent("account_id");
    return this.run("SELECT * FROM accounts ORDER BY created_at, id").map((r) => {
      const { ok, errors } = usage.get(r.id) ?? { ok: 0, errors: 0 };
      return {
        id: r.id, name: r.name, label: r.label, identity: r.identity, enabled: Boolean(r.enabled), status: r.status,
        lastError: r.last_error, checkedAt: r.checked_at, createdAt: r.created_at,
        requests30d: ok + errors, errors30d: errors,
      };
    });
  }

  private account = (id: string) => this.accounts().find((a) => a.id === id)!;

  /** null when they cannot be decrypted. */
  async credentials(id: string): Promise<Credentials | null> {
    const [r] = this.run("SELECT credentials FROM accounts WHERE id = ?", id);
    const text = r && (await this.vault.open(r.credentials));
    return text ? JSON.parse(text) : null;
  }

  /** Which unique value another account already has. */
  private taken(name?: string, identity?: string, except = ""): "name" | "identity" | null {
    if (identity && this.run("SELECT 1 FROM accounts WHERE identity = ? AND id <> ?", identity, except).length) return "identity";
    if (name && this.run("SELECT 1 FROM accounts WHERE name = ? AND id <> ?", name, except).length) return "name";
    return null;
  }

  /** Adds the account together with an API key of its own. */
  async addAccount(
    a: { name: string; label: string | null; identity: string | null; credentials: Credentials; status: AccountStatus; lastError: string | null }
  ): Promise<Account | "name" | "identity"> {
    const [sealed, key] = await Promise.all([this.vault.seal(JSON.stringify(a.credentials)), this.newToken()]);
    const taken = this.taken(a.name, a.identity ?? undefined);
    if (taken) return taken;
    const id = crypto.randomUUID();
    this.ctx.storage.transactionSync(() => {
      this.run("INSERT INTO accounts VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)",
        id, a.name, a.label, a.identity, sealed, a.status, a.lastError, now(), now());
      this.insertKey({ name: a.name, access: "write", accountIds: [id], expiresAt: null }, key);
    });
    return this.account(id);
  }

  async patchAccount(id: string, p: AccountPatch): Promise<Account | "name" | "identity" | null> {
    const sealed = p.credentials ? await this.vault.seal(JSON.stringify(p.credentials)) : null;
    const [r] = this.run("SELECT * FROM accounts WHERE id = ?", id);
    if (!r) return null;
    const taken = this.taken(p.name, p.identity, id);
    if (taken) return taken;
    this.run(
      `UPDATE accounts SET name = ?, label = ?, identity = ?, credentials = ?, enabled = ?, status = ?, last_error = ?,
        checked_at = ? WHERE id = ?`,
      p.name ?? r.name, p.label ?? r.label, p.identity ?? r.identity, sealed ?? r.credentials,
      p.enabled === undefined ? r.enabled : Number(p.enabled), p.status ?? r.status,
      p.lastError === undefined ? r.last_error : p.lastError, p.status ? now() : r.checked_at, id
    );
    return this.account(id);
  }

  /** Also removes the account from every key, and keys that had only this one. */
  deleteAccount(id: string): boolean {
    return this.ctx.storage.transactionSync(() => {
      this.run(
        `DELETE FROM keys WHERE id IN (SELECT key_id FROM key_accounts GROUP BY key_id
          HAVING COUNT(*) = 1 AND MAX(account_id) = ?)`, id);
      this.run("DELETE FROM key_accounts WHERE account_id = ?", id);
      return this.run("DELETE FROM accounts WHERE id = ? RETURNING id", id).length > 0;
    });
  }

  // ---- API keys ----

  keys(): ApiKey[] {
    const links = this.run("SELECT * FROM key_accounts ORDER BY position");
    const usage = this.recent("key_id");
    return this.run("SELECT * FROM keys ORDER BY created_at, id").map((r) => {
      const { ok, errors } = usage.get(r.id) ?? { ok: 0, errors: 0 };
      return {
        id: r.id, name: r.name, token: r.masked, enabled: Boolean(r.enabled), access: r.access,
        accountIds: links.filter((l) => l.key_id === r.id).map((l) => l.account_id),
        expiresAt: r.expires_at, createdAt: r.created_at, lastUsedAt: r.last_used_at,
        requests30d: ok + errors, errors30d: errors,
      };
    });
  }

  private async newToken() {
    const token = config.keyPrefix + randomToken();
    const masked = `${token.slice(0, config.keyPrefix.length + 4)}…${token.slice(-4)}`;
    return { token, masked, hash: await sha256(token), sealed: await this.vault.seal(token) };
  }

  private insertKey(k: KeySettings, t: { masked: string; hash: string; sealed: string }): string {
    const id = crypto.randomUUID();
    this.run("INSERT INTO keys VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, NULL)",
      id, k.name, t.sealed, t.hash, t.masked, k.access, k.expiresAt, now());
    this.linkKey(id, k.accountIds);
    return id;
  }

  private linkKey(id: string, accountIds: string[]) {
    this.run("DELETE FROM key_accounts WHERE key_id = ?", id);
    accountIds.forEach((a, i) => this.run("INSERT INTO key_accounts VALUES (?, ?, ?)", id, a, i));
  }

  async addKey(settings: KeySettings): Promise<{ key: ApiKey; token: string }> {
    const token = await this.newToken();
    const id = this.ctx.storage.transactionSync(() => this.insertKey(settings, token));
    return { key: this.keys().find((k) => k.id === id)!, token: token.token };
  }

  patchKey(id: string, p: Partial<KeySettings> & { enabled?: boolean }): ApiKey | null {
    const [r] = this.run("SELECT * FROM keys WHERE id = ?", id);
    if (!r) return null;
    this.ctx.storage.transactionSync(() => {
      this.run("UPDATE keys SET name = ?, enabled = ?, access = ?, expires_at = ? WHERE id = ?",
        p.name ?? r.name, p.enabled === undefined ? r.enabled : Number(p.enabled), p.access ?? r.access,
        p.expiresAt === undefined ? r.expires_at : p.expiresAt, id);
      if (p.accountIds) this.linkKey(id, p.accountIds);
    });
    return this.keys().find((k) => k.id === id)!;
  }

  /** Replaces the key; the old one stops working at once. */
  async regenerateKey(id: string): Promise<string | null> {
    const t = await this.newToken();
    const rows = this.run("UPDATE keys SET token = ?, token_hash = ?, masked = ? WHERE id = ? RETURNING id",
      t.sealed, t.hash, t.masked, id);
    return rows.length ? t.token : null;
  }

  async keyToken(id: string): Promise<string | null> {
    const [r] = this.run("SELECT token FROM keys WHERE id = ?", id);
    return r ? this.vault.open(r.token) : null;
  }

  deleteKey(id: string): boolean {
    this.run("DELETE FROM key_accounts WHERE key_id = ?", id);
    return this.run("DELETE FROM keys WHERE id = ? RETURNING id", id).length > 0;
  }

  /** The working key with this token, if any. */
  async findKey(token: string): Promise<{ id: string; access: Access; accountIds: string[] } | null> {
    const [key] = this.run(
      "SELECT id, access FROM keys WHERE token_hash = ? AND enabled = 1 AND (expires_at IS NULL OR expires_at > ?)",
      await sha256(token), now()
    );
    if (!key) return null;
    const links = this.run("SELECT account_id FROM key_accounts WHERE key_id = ? ORDER BY position", key.id);
    return { id: key.id, access: key.access, accountIds: links.map((l) => l.account_id) };
  }

  // ---- usage ----

  record(e: UsageEvent): void {
    const today = dayOf(Date.now());
    this.run(
      `INSERT INTO usage VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET ok = ok + excluded.ok, errors = errors + excluded.errors`,
      today, e.keyId, e.accountId, e.tool, e.ok ? 1 : 0, e.ok ? 0 : 1
    );
    this.run("UPDATE keys SET last_used_at = ? WHERE id = ?", now(), e.keyId);
    if (e.session) {
      const status = e.session.ok ? "ok" : "failed";
      const error = e.session.ok ? null : e.session.error;
      this.run(
        "UPDATE accounts SET status = ?, last_error = ?, checked_at = ? WHERE id = ? AND (status <> ? OR last_error IS NOT ?)",
        status, error, now(), e.accountId, status, error
      );
    }
    if (this.prunedOn !== today) {
      this.run("DELETE FROM usage WHERE day < ?", dayOf(Date.now() - USAGE_DAYS * DAY));
      this.prunedOn = today;
    }
  }

  /** Counts for the last `days` days (UTC), every day present. */
  usage(days: number, keyId: string | null, accountId: string | null): Usage {
    const where = "day >= ? AND (? IS NULL OR key_id = ?) AND (? IS NULL OR account_id = ?)";
    const args = [dayOf(Date.now() - (days - 1) * DAY), keyId, keyId, accountId, accountId];
    const by = (column: string) =>
      this.run(
        `SELECT ${column} AS id, SUM(ok) AS ok, SUM(errors) AS errors FROM usage WHERE ${where}
          GROUP BY ${column} ORDER BY SUM(ok) + SUM(errors) DESC, ${column}`, ...args
      ) as (Count & { id: string })[];
    const perDay = new Map(by("day").map((r) => [r.id, r]));
    return {
      days: Array.from({ length: days }, (_, i) => {
        const day = dayOf(Date.now() - (days - 1 - i) * DAY);
        return { day, ok: perDay.get(day)?.ok ?? 0, errors: perDay.get(day)?.errors ?? 0 };
      }),
      tools: by("tool"),
      keys: by("key_id"),
      accounts: by("account_id"),
    };
  }

  // ---- login ----

  /** A new login code, or null when too many were requested recently. */
  async startLogin(email: string, ip: string): Promise<{ id: string; code: string } | null> {
    const code = randomCode();
    const id = randomToken();
    const hash = await sha256(`${id}:${code}`);
    // No awaits from here on: the limit check and the insert must be one step.
    const t = Date.now();
    this.run("DELETE FROM login_codes WHERE created_at < ?", t - 60 * MINUTE);
    const [n] = this.run(
      "SELECT COUNT(*) AS total, COALESCE(SUM(email = ?), 0) AS email, COALESCE(SUM(ip = ? AND created_at > ?), 0) AS ip FROM login_codes",
      email, ip, t - CODE_TTL
    );
    if (n.total >= CODES_IN_TOTAL || n.email >= CODES_PER_EMAIL || n.ip >= CODES_PER_IP) return null;
    this.run("INSERT INTO login_codes VALUES (?, ?, ?, ?, 0, ?)", id, hash, email, ip, t);
    return { id, code };
  }

  /** The email of a correct code. A code works once and allows few attempts. */
  async finishLogin(id: string, code: string): Promise<string | null> {
    const hash = await sha256(`${id}:${code}`);
    const [row] = this.run(
      "UPDATE login_codes SET attempts = attempts + 1 WHERE id = ? AND created_at > ? RETURNING *",
      id, Date.now() - CODE_TTL
    );
    if (!row || row.attempts > CODE_ATTEMPTS || row.code_hash !== hash) return null;
    // Spent, but kept for the hourly limits.
    this.run("UPDATE login_codes SET attempts = ? WHERE id = ?", CODE_ATTEMPTS, id);
    return row.email;
  }

  async createSession(subject: string): Promise<string> {
    const token = randomToken();
    const hash = await sha256(token);
    this.run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
    this.run("INSERT INTO sessions VALUES (?, ?, ?, ?)", hash, subject, Date.now(), Date.now() + SESSION_TTL);
    return token;
  }

  async sessionSubject(token: string): Promise<string | null> {
    const [row] = this.run(
      "SELECT subject FROM sessions WHERE token_hash = ? AND expires_at > ?", await sha256(token), Date.now());
    return row?.subject ?? null;
  }

  async endSession(token: string): Promise<void> {
    this.run("DELETE FROM sessions WHERE token_hash = ?", await sha256(token));
  }

  /** Every running login; `current` marks the one asking. */
  async sessions(token: string): Promise<{ subject: string; createdAt: string; current: boolean }[]> {
    const hash = await sha256(token);
    return this.run("SELECT * FROM sessions WHERE expires_at > ? ORDER BY created_at DESC", Date.now())
      .map((r) => ({ subject: r.subject, createdAt: new Date(r.created_at).toISOString(), current: r.token_hash === hash }));
  }

  async endOtherSessions(token: string): Promise<void> {
    this.run("DELETE FROM sessions WHERE token_hash <> ?", await sha256(token));
  }
}
