// EXAMPLE: the one place that talks to GitHub.
import { callService } from "../core/errors.ts";

/** `token` is left out for public data. */
export async function github(token: string | undefined, path: string, init: RequestInit = {}): Promise<any> {
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "mcp-worker",
    ...(token && { authorization: `Bearer ${token}` }),
  };
  return (await callService(`https://api.github.com${path}`, { ...init, headers })).json();
}
