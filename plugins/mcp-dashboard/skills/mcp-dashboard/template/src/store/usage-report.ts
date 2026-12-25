import { DAY, dayOf } from "./base.ts";
import type { CountOf, Usage } from "./types.ts";
import { UsageLog } from "./usage.ts";

export class UsageReport extends UsageLog {
  /** Counts for the last `days` days (UTC), every day present. */
  usage(days: number, keyId: string | null, accountId: string | null): Usage {
    const firstDay = Date.now() - (days - 1) * DAY;
    const by = (column: string): CountOf[] =>
      this.run(
        `SELECT ${column} AS id, SUM(ok) AS ok, SUM(errors) AS errors FROM usage
          WHERE day >= ? AND (? IS NULL OR key_id = ?) AND (? IS NULL OR account_id = ?)
          GROUP BY ${column} ORDER BY SUM(ok) + SUM(errors) DESC, ${column}`,
        ...[dayOf(firstDay), keyId, keyId, accountId, accountId],
      );
    const perDay = new Map(by("day").map((r) => [r.id, r]));
    return {
      days: Array.from({ length: days }, (_, i) => {
        const day = dayOf(firstDay + i * DAY);
        return { day, ok: perDay.get(day)?.ok ?? 0, errors: perDay.get(day)?.errors ?? 0 };
      }),
      tools: by("tool"),
      keys: by("key_id"),
      accounts: by("account_id"),
    };
  }
}
