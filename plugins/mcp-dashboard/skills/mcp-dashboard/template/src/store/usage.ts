import { AccountChanges } from "./account-changes.ts";
import { DAY, dayOf, now } from "./base.ts";
import type { UsageEvent } from "./types.ts";

export const USAGE_DAYS = 90;

export class UsageLog extends AccountChanges {
  private prunedOn = "";

  record(e: UsageEvent): void {
    const today = dayOf(Date.now());
    this.run(
      `INSERT INTO usage VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET ok = ok + excluded.ok, errors = errors + excluded.errors`,
      ...[today, e.keyId, e.accountId, e.tool, e.ok ? 1 : 0, e.ok ? 0 : 1],
    );
    this.run("UPDATE keys SET last_used_at = ? WHERE id = ?", now(), e.keyId);
    if (e.session) this.noteHealth(e.accountId, e.session);
    if (this.prunedOn === today) return;
    this.run("DELETE FROM usage WHERE day < ?", dayOf(Date.now() - USAGE_DAYS * DAY));
    this.prunedOn = today;
  }

  /** Writes only when something changed. */
  private noteHealth(accountId: string, session: NonNullable<UsageEvent["session"]>) {
    const [status, error] = session.ok ? ["ok", null] : ["failed", session.error];
    this.run(
      `UPDATE accounts SET status = ?, last_error = ?, checked_at = ?
        WHERE id = ? AND (status <> ? OR last_error IS NOT ?)`,
      ...[status, error, now(), accountId, status, error],
    );
  }
}
