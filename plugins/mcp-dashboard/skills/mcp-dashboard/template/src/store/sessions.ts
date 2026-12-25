import { randomToken, sha256 } from "../core/crypto.ts";
import { DAY } from "./base.ts";
import { Logins } from "./logins.ts";

const SESSION_TTL = 7 * DAY;

export class Sessions extends Logins {
  async createSession(subject: string): Promise<string> {
    const token = randomToken();
    const hash = await sha256(token);
    this.run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
    this.run("INSERT INTO sessions VALUES (?, ?, ?, ?)", hash, subject, Date.now(), Date.now() + SESSION_TTL);
    return token;
  }

  async sessionSubject(token: string): Promise<string | null> {
    const find = "SELECT subject FROM sessions WHERE token_hash = ? AND expires_at > ?";
    return this.run(find, await sha256(token), Date.now())[0]?.subject ?? null;
  }

  async endSession(token: string): Promise<void> {
    this.run("DELETE FROM sessions WHERE token_hash = ?", await sha256(token));
  }

  /** Every running login; `current` marks the one asking. */
  async sessions(token: string): Promise<{ subject: string; createdAt: string; current: boolean }[]> {
    const hash = await sha256(token);
    const rows = this.run("SELECT * FROM sessions WHERE expires_at > ? ORDER BY created_at DESC", Date.now());
    return rows.map((r) => ({
      subject: r.subject,
      createdAt: new Date(r.created_at).toISOString(),
      current: r.token_hash === hash,
    }));
  }

  async endOtherSessions(token: string): Promise<void> {
    this.run("DELETE FROM sessions WHERE token_hash <> ?", await sha256(token));
  }
}
