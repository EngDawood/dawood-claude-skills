// Runs the bundled worker in Miniflare. Nothing reaches the network: calls to the
// service and the mail binding are answered here.
import { readdirSync, readFileSync } from "node:fs";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

export const ADMIN = "admin-token-for-the-tests-0123456789";
export const ORIGIN = "https://worker.test";

export interface Options {
  build?: "real" | "accounts" | "no-accounts";
  bindings?: Record<string, string>;
  /** Keeps the Store in this directory, to restart the worker on it. */
  persist?: string;
}

export async function startWorker({ build = "accounts", bindings, persist }: Options = {}) {
  const dir = `dist/test-${build}`;
  const mails: { to: string; subject: string; text: string }[] = [];
  const state = {
    /** The service: by default the secret "s-7" belongs to account 7, "user7", and "bad" is refused. */
    upstream: (req: Request): Response | Promise<Response> => {
      const secret = req.headers.get("authorization") ?? "";
      if (secret === "bad") return new Response("no", { status: 401 });
      if (secret === "down") return new Response("oops", { status: 503 });
      const id = secret.split("-").at(-1);
      return Response.json({ id, login: `user${id}` });
    },
  };
  const outboundService = async (req: any) => {
    if (new URL(req.url).hostname === "mail.test") {
      mails.push(await req.json());
      return new Response();
    }
    return state.upstream(req);
  };
  const compatibilityDate = "2026-12-01";
  const mf = new Miniflare(convertV4MiniflareOptions({
    workers: [
      {
        name: "worker",
        modules: readdirSync(dir).filter((f) => f.endsWith(".js")).sort((a) => (a === "index.js" ? -1 : 1))
          .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(`${dir}/${path}`, "utf8") })),
        modulesRoot: ".",
        compatibilityDate,
        compatibilityFlags: ["nodejs_compat"],
        bindings: { ADMIN_TOKEN: ADMIN, ENCRYPTION_KEY: "test-key", ADMIN_EMAILS: "Boss@Example.com, second@example.com", LOGIN_FROM: "login@example.com", ...bindings },
        durableObjects: { STORE: { className: "Store", useSQLite: true } },
        serviceBindings: { EMAIL: "mail" },
        outboundService,
      },
      {
        name: "mail",
        modules: true,
        compatibilityDate,
        script: `import { WorkerEntrypoint } from "cloudflare:workers";
          export default class extends WorkerEntrypoint {
            async send(m) { await fetch("https://mail.test/", { method: "POST", body: JSON.stringify(m) }); }
          }`,
        outboundService,
      },
    ],
    ...(persist ? { resourcePersistencePath: persist } : {}),
  } as any));

  /** One request, with the admin token unless `headers` says otherwise. */
  const request = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await mf.dispatchFetch(ORIGIN + path, {
      method,
      redirect: "manual",
      headers: { authorization: `Bearer ${ADMIN}`, "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json: any;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, headers: res.headers, text, json };
  };

  const rpc = async (method: string, params: unknown = {}, token = ADMIN) =>
    (await request("POST", "/mcp", { jsonrpc: "2.0", id: 1, method, params },
      { authorization: `Bearer ${token}`, accept: "application/json, text/event-stream" })).json.result;

  /** One MCP tool call. */
  const tool = async (name: string, args: unknown = {}, token = ADMIN): Promise<{ isError: boolean; text: string }> => {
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

  return { mails, state, request, rpc, tool, addAccount, addKey, stop: () => mf.dispose() };
}

export type TestWorker = Awaited<ReturnType<typeof startWorker>>;
