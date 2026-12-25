import type { Credentials } from "../core/connector.ts";
import { Keys } from "./keys.ts";
import type { Account, Taken } from "./types.ts";

export class Accounts extends Keys {
  accounts(): Account[] {
    const recent = this.recent("account_id");
    return this.run("SELECT * FROM accounts ORDER BY created_at, id").map((r) => ({
      ...{ id: r.id, name: r.name, label: r.label, identity: r.identity, enabled: Boolean(r.enabled) },
      ...{ status: r.status, lastError: r.last_error, checkedAt: r.checked_at, createdAt: r.created_at },
      ...recent(r.id),
    }));
  }

  account(id: string): Account | null {
    return this.accounts().find((a) => a.id === id) ?? null;
  }

  /** null when they cannot be decrypted. */
  async credentials(id: string): Promise<Credentials | null> {
    const [r] = this.run("SELECT credentials FROM accounts WHERE id = ?", id);
    const text = r && (await this.vault.open(r.credentials));
    return text ? JSON.parse(text) : null;
  }

  /** Which of these values another account already has. */
  protected taken(name?: string, identity?: string | null, except = ""): Taken | null {
    const used = (column: Taken, value?: string | null) =>
      value && this.run(`SELECT 1 FROM accounts WHERE ${column} = ? AND id <> ?`, value, except).length;
    return used("identity", identity) ? "identity" : used("name", name) ? "name" : null;
  }
}
