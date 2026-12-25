import { now } from "./base.ts";
import { KeyTokens } from "./key-tokens.ts";
import type { ApiKey, KeySettings } from "./types.ts";

type NewToken = { masked: string; hash: string; sealed: string };

export class Keys extends KeyTokens {
  keys(): ApiKey[] {
    const links = this.run("SELECT * FROM key_accounts ORDER BY position");
    const recent = this.recent("key_id");
    return this.run("SELECT * FROM keys ORDER BY created_at, id").map((r) => ({
      ...{ id: r.id, name: r.name, token: r.masked, enabled: Boolean(r.enabled), access: r.access },
      ...{ expiresAt: r.expires_at, createdAt: r.created_at, lastUsedAt: r.last_used_at, ...recent(r.id) },
      accountIds: links.filter((l) => l.key_id === r.id).map((l) => l.account_id),
    }));
  }

  key(id: string): ApiKey | null {
    return this.keys().find((k) => k.id === id) ?? null;
  }

  protected insertKey(k: KeySettings, t: NewToken): string {
    const id = crypto.randomUUID();
    const values = [id, k.name, t.sealed, t.hash, t.masked, k.access, k.expiresAt, now()];
    this.run("INSERT INTO keys VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, NULL)", ...values);
    this.linkKey(id, k.accountIds);
    return id;
  }

  private linkKey(id: string, accountIds: string[]) {
    this.run("DELETE FROM key_accounts WHERE key_id = ?", id);
    accountIds.forEach((a, i) => this.run("INSERT INTO key_accounts VALUES (?, ?, ?)", id, a, i));
  }

  async addKey(settings: KeySettings): Promise<{ key: ApiKey; token: string }> {
    const token = await this.newToken();
    const id = this.atomic(() => this.insertKey(settings, token));
    return { key: this.key(id)!, token: token.token };
  }

  patchKey(id: string, patch: Partial<KeySettings> & { enabled?: boolean }): ApiKey | null {
    const old = this.key(id);
    if (!old) return null;
    const k = { ...old, ...patch };
    this.atomic(() => {
      const change = "UPDATE keys SET name = ?, enabled = ?, access = ?, expires_at = ? WHERE id = ?";
      this.run(change, k.name, Number(k.enabled), k.access, k.expiresAt, id);
      if (patch.accountIds) this.linkKey(id, patch.accountIds);
    });
    return this.key(id);
  }

  deleteKey(id: string): boolean {
    this.run("DELETE FROM key_accounts WHERE key_id = ?", id);
    return this.run("DELETE FROM keys WHERE id = ? RETURNING id", id).length > 0;
  }
}
