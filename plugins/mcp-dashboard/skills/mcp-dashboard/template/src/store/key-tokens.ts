import { config } from "../config.ts";
import { randomToken, sha256 } from "../core/crypto.ts";
import { Base, now } from "./base.ts";
import type { Access } from "./types.ts";

/** The secret part of an API key: found by its hash, shown again from its encrypted copy. */
export class KeyTokens extends Base {
  protected async newToken() {
    const token = config.keyPrefix + randomToken();
    const masked = `${token.slice(0, config.keyPrefix.length + 4)}…${token.slice(-4)}`;
    return { token, masked, hash: await sha256(token), sealed: await this.vault.seal(token) };
  }

  /** The whole key; null when it cannot be decrypted. */
  async keyToken(id: string): Promise<string | null> {
    const [r] = this.run("SELECT token FROM keys WHERE id = ?", id);
    return r ? this.vault.open(r.token) : null;
  }

  /** Replaces the key; the old one stops working at once. */
  async regenerateKey(id: string): Promise<string | null> {
    const t = await this.newToken();
    const change = "UPDATE keys SET token = ?, token_hash = ?, masked = ? WHERE id = ? RETURNING id";
    return this.run(change, t.sealed, t.hash, t.masked, id).length ? t.token : null;
  }

  /** The working key with this token, if any. */
  async findKey(token: string): Promise<{ id: string; access: Access; accountIds: string[] } | null> {
    const [key] = this.run(
      `SELECT id, access FROM keys
        WHERE token_hash = ? AND enabled = 1 AND (expires_at IS NULL OR expires_at > ?)`,
      await sha256(token),
      now(),
    );
    if (!key) return null;
    const links = this.run("SELECT account_id FROM key_accounts WHERE key_id = ? ORDER BY position", key.id);
    return { id: key.id, access: key.access, accountIds: links.map((l) => l.account_id) };
  }
}
