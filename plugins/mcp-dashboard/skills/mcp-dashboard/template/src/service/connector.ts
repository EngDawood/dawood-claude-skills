// EXAMPLE: GitHub accounts, connected with a personal access token.
import { callService, errorMessage, HttpError, UpstreamError } from "../core/errors.ts";
import type { Connector, Credentials } from "../core/service.ts";

export async function github(credentials: Credentials, path: string, init: RequestInit = {}): Promise<any> {
  const res = await callService(`https://api.github.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${credentials.token}`,
      accept: "application/vnd.github+json",
      "user-agent": "mcp-worker",
    },
  });
  return res.json();
}

const REJECTED = "GitHub rejected this token. Create a new one and replace it.";

export const connector: Connector = {
  noun: "GitHub account",
  help: "On GitHub, open Settings > Developer settings > Personal access tokens > Fine-grained tokens, create a token for the repositories you want to use, and paste it here.",
  fields: [{ name: "token", label: "Personal access token", placeholder: "github_pat_…" }],

  normalize({ token }) {
    if (/\s/.test(token)) throw new HttpError("the token must not contain spaces");
    return { token };
  },

  async check(credentials) {
    try {
      const user = await github(credentials, "/user");
      return { status: "ok", identity: String(user.id), label: user.login };
    } catch (e) {
      if (connector.rejected(e)) return { status: "failed", error: REJECTED };
      return { status: "unknown", error: errorMessage(e) };
    }
  },

  rejected: (e) => (e instanceof UpstreamError && e.status === 401 ? REJECTED : undefined),

  async quota(credentials) {
    const { resources } = await github(credentials, "/rate_limit");
    return [
      ["API requests this hour", resources.core] as const,
      ["Searches this minute", resources.search] as const,
    ].map(([label, r]) => ({ label, used: r.used, limit: r.limit, resetsAt: new Date(r.reset * 1000).toISOString() }));
  },
};
