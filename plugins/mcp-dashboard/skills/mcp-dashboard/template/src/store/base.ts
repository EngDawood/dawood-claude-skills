import { DurableObject } from "cloudflare:workers";
import { Vault } from "../core/vault.ts";
import type { Env } from "../env.ts";
import { TABLES } from "./schema.ts";
import type { Requests } from "./types.ts";

export const DAY = 24 * 60 * 60_000;
export const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const now = () => new Date().toISOString();

type Value = string | number | null;

export class Base extends DurableObject<Env> {
  // Awaiting crypto lets other requests in, so seal before a write and open after
  // a read; never in the middle of a read-change-write.
  protected vault: Vault;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.vault = new Vault(env.ENCRYPTION_KEY);
    for (const table of TABLES) this.run(table);
  }

  protected run(sql: string, ...args: Value[]): any[] {
    return this.ctx.storage.sql.exec(sql, ...args).toArray();
  }

  /** All of it or nothing. */
  protected atomic<T>(change: () => T): T {
    return this.ctx.storage.transactionSync(change);
  }

  /** Requests and errors of the last 30 days, by the ids in `column`. */
  protected recent(column: "key_id" | "account_id"): (id: string) => Requests {
    const rows = this.run(
      `SELECT ${column} AS id, SUM(ok) + SUM(errors) AS requests30d, SUM(errors) AS errors30d
        FROM usage WHERE day >= ? GROUP BY ${column}`,
      dayOf(Date.now() - 29 * DAY),
    );
    const byId = new Map(rows.map(({ id, ...counts }) => [id, counts]));
    return (id) => byId.get(id) ?? { requests30d: 0, errors30d: 0 };
  }
}
