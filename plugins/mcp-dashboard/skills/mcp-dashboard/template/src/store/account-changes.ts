import { Accounts } from "./accounts.ts";
import { now } from "./base.ts";
import type { Account, AccountPatch, NewAccount, Taken } from "./types.ts";

export class AccountChanges extends Accounts {
  /** Adds the account together with an API key of its own. */
  async addAccount(a: NewAccount): Promise<Account | Taken> {
    const [sealed, key] = await Promise.all([this.vault.seal(JSON.stringify(a.credentials)), this.newToken()]);
    const taken = this.taken(a.name, a.identity);
    if (taken) return taken;
    const id = crypto.randomUUID();
    const values = [id, a.name, a.label, a.identity, sealed, a.status, a.lastError, now(), now()];
    this.atomic(() => {
      this.run("INSERT INTO accounts VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)", ...values);
      this.insertKey({ name: a.name, access: "write", accountIds: [id], expiresAt: null }, key);
    });
    return this.account(id)!;
  }

  async patchAccount(id: string, patch: AccountPatch): Promise<Account | Taken | null> {
    const sealed = patch.credentials ? await this.vault.seal(JSON.stringify(patch.credentials)) : null;
    const old = this.account(id);
    if (!old) return null;
    const taken = this.taken(patch.name, patch.identity, id);
    if (taken) return taken;
    const a = { ...old, ...patch, checkedAt: patch.status ? now() : old.checkedAt };
    this.run(
      `UPDATE accounts SET name = ?, label = ?, identity = ?, enabled = ?, status = ?, last_error = ?, checked_at = ?,
        credentials = COALESCE(?, credentials) WHERE id = ?`,
      ...[a.name, a.label, a.identity, Number(a.enabled), a.status, a.lastError, a.checkedAt, sealed, id],
    );
    return this.account(id);
  }

  /** Also removes the account from every key, and keys that had only this one. */
  deleteAccount(id: string): boolean {
    return this.atomic(() => {
      const onlyThis = "SELECT key_id FROM key_accounts GROUP BY key_id HAVING COUNT(*) = 1 AND MAX(account_id) = ?";
      this.run(`DELETE FROM keys WHERE id IN (${onlyThis})`, id);
      this.run("DELETE FROM key_accounts WHERE account_id = ?", id);
      return this.run("DELETE FROM accounts WHERE id = ? RETURNING id", id).length > 0;
    });
  }
}
