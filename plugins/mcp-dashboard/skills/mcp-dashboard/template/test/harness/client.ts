import type { Miniflare } from "miniflare";

export const ORIGIN = "https://worker.test";
/** Headers of a request from the dashboard, without the admin token. */
export const BROWSER = { authorization: "", origin: ORIGIN };

type Headers = Record<string, string>;

export function client(mf: Miniflare, admin: string) {
  /** One request, with the admin token unless `headers` says otherwise. */
  const request = async (method: string, path: string, body?: unknown, headers: Headers = {}) => {
    const res = await mf.dispatchFetch(ORIGIN + path, {
      ...{ method, redirect: "manual" },
      headers: { authorization: `Bearer ${admin}`, "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const isJson = res.headers.get("content-type")?.includes("json");
    return { status: res.status, headers: res.headers, text, json: isJson ? JSON.parse(text) : undefined };
  };

  /** One MCP request; an empty token means none. */
  const rpc = async (method: string, params: unknown = {}, token = admin) => {
    const headers = { authorization: token && `Bearer ${token}`, accept: "application/json, text/event-stream" };
    const res = await request("POST", "/mcp", { jsonrpc: "2.0", id: 1, method, params }, headers);
    return res.json.result ?? res;
  };

  /** One MCP tool call. */
  const tool = async (name: string, args: unknown = {}, token = admin): Promise<{ isError: boolean; text: string }> => {
    const { content, isError } = await rpc("tools/call", { name, arguments: args }, token);
    return { isError: Boolean(isError), text: content[0].text };
  };

  /** Connects an account of the stand-in service. */
  const addAccount = async (name: string, secret: string) =>
    (await request("POST", "/api/accounts", { name, credentials: { secret } })).json.account;

  const addKey = async (settings: object): Promise<{ id: string; token: string }> => {
    const { key, token } = (await request("POST", "/api/keys", settings)).json;
    return { id: key.id, token };
  };

  return { request, rpc, tool, addAccount, addKey };
}
