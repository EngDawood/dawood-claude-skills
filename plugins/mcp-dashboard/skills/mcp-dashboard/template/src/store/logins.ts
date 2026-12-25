import { randomCode, randomToken, sha256 } from "../core/crypto.ts";
import { UsageReport } from "./usage-report.ts";

const MINUTE = 60_000;
const CODE_TTL = 10 * MINUTE;
const CODE_ATTEMPTS = 5;
const PER_EMAIL = 5; // per hour
const PER_IP = 3; // per CODE_TTL
const IN_TOTAL = 200; // per hour

export class Logins extends UsageReport {
  /** A new login code, or null when too many were requested recently. */
  async startLogin(email: string, ip: string): Promise<{ id: string; code: string } | null> {
    const code = randomCode();
    const id = randomToken();
    const hash = await sha256(`${id}:${code}`);
    // No awaits from here on: the limit check and the insert must be one step.
    const t = Date.now();
    this.run("DELETE FROM login_codes WHERE created_at < ?", t - 60 * MINUTE);
    const [n] = this.run(
      `SELECT COUNT(*) AS total, COALESCE(SUM(email = ?), 0) AS email,
        COALESCE(SUM(ip = ? AND created_at > ?), 0) AS ip FROM login_codes`,
      ...[email, ip, t - CODE_TTL],
    );
    if (n.total >= IN_TOTAL || n.email >= PER_EMAIL || n.ip >= PER_IP) return null;
    this.run("INSERT INTO login_codes VALUES (?, ?, ?, ?, 0, ?)", id, hash, email, ip, t);
    return { id, code };
  }

  /** The email of a correct code. A code works once and allows few attempts. */
  async finishLogin(id: string, code: string): Promise<string | null> {
    const hash = await sha256(`${id}:${code}`);
    const attempt = "UPDATE login_codes SET attempts = attempts + 1 WHERE id = ? AND created_at > ? RETURNING *";
    const [row] = this.run(attempt, id, Date.now() - CODE_TTL);
    if (!row || row.attempts > CODE_ATTEMPTS || row.code_hash !== hash) return null;
    // Spent, but kept for the hourly limits.
    this.run("UPDATE login_codes SET attempts = ? WHERE id = ?", CODE_ATTEMPTS, id);
    return row.email;
  }
}
