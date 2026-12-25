// EXAMPLE: GitHub accounts, connected with a personal access token.
import type { Connector } from "../core/connector.ts";
import { errorMessage, HttpError, UpstreamError } from "../core/errors.ts";
import { github } from "./github.ts";

const REJECTED = "GitHub rejected this token. Create a new one and replace it.";

export const connector: Connector = {
  noun: "GitHub account",
  help:
    "On GitHub, open Settings > Developer settings > Personal access tokens > Fine-grained tokens, " +
    "create a token for the repositories you want to use, and paste it here.",
  fields: [{ name: "token", label: "Personal access token", placeholder: "github_pat_…" }],

  normalize({ token }) {
    if (/\s/.test(token)) throw new HttpError("the token must not contain spaces");
    return { token };
  },

  async check({ token }) {
    try {
      const user = await github(token, "/user");
      return { status: "ok", identity: String(user.id), label: user.login };
    } catch (e) {
      if (connector.rejected(e)) return { status: "failed", error: REJECTED };
      return { status: "unknown", error: errorMessage(e) };
    }
  },

  rejected: (e) => (e instanceof UpstreamError && e.status === 401 ? REJECTED : undefined),

  async quota({ token }) {
    const { core, search } = (await github(token, "/rate_limit")).resources;
    const show = (label: string, r: { used: number; limit: number; reset: number }) => {
      return { label, used: r.used, limit: r.limit, resetsAt: new Date(r.reset * 1000).toISOString() };
    };
    return [show("API requests this hour", core), show("Searches this minute", search)];
  },
};
