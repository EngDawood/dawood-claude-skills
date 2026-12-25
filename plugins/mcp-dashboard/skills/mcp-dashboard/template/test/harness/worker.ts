import { client } from "./client.ts";
import { runWorker } from "./miniflare.ts";

export const ADMIN = "admin-token-for-the-tests-0123456789";

export interface Options {
  build?: "real" | "accounts" | "no-accounts";
  bindings?: Record<string, string>;
  /** Keeps the Store in this directory, to restart the worker on it. */
  persist?: string;
}

const DEFAULTS = {
  ADMIN_TOKEN: ADMIN,
  ENCRYPTION_KEY: "test-key",
  ADMIN_EMAILS: "Boss@Example.com, second@example.com",
  LOGIN_FROM: "login@example.com",
};

/** The stand-in service: the secret "s-7" belongs to account 7, "bad" is refused, "down" is an outage. */
function standIn(req: Request): Response {
  const secret = req.headers.get("authorization") ?? "";
  if (secret === "bad") return new Response("no", { status: 401 });
  if (secret === "down") return new Response("oops", { status: 503 });
  const id = secret.split("-").at(-1);
  return Response.json({ id, login: `user${id}` });
}

export async function startWorker({ build = "accounts", bindings, persist }: Options = {}) {
  const mails: { to: string; subject: string; text: string }[] = [];
  /** Answers for the service; replace it in a test. */
  const state = { upstream: standIn as (req: Request) => Response | Promise<Response> };
  const answer = async (req: any) => {
    if (new URL(req.url).hostname !== "mail.test") return state.upstream(req);
    mails.push(await req.json());
    return new Response();
  };
  const mf = runWorker(build, { ...DEFAULTS, ...bindings }, answer, persist);
  return { mails, state, ...client(mf, ADMIN), stop: () => mf.dispose() };
}

export type TestWorker = Awaited<ReturnType<typeof startWorker>>;
