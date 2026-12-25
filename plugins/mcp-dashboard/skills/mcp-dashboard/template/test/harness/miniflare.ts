// The bundled worker in Miniflare. Nothing reaches the network: `answer` gets every
// outgoing request, and emails arrive there as requests to https://mail.test/.
import { readdirSync, readFileSync } from "node:fs";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

const compatibilityDate = "2026-12-01";
const MAIL = `import { WorkerEntrypoint } from "cloudflare:workers";
  export default class extends WorkerEntrypoint {
    async send(m) { await fetch("https://mail.test/", { method: "POST", body: JSON.stringify(m) }); }
  }`;

function modulesOf(dir: string) {
  const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
  const entryFirst = files.sort((a) => (a === "index.js" ? -1 : 1));
  return entryFirst.map((path) => ({ type: "ESModule", path, contents: readFileSync(`${dir}/${path}`, "utf8") }));
}

export function runWorker(
  build: string,
  bindings: Record<string, string>,
  answer: (req: any) => Promise<Response>,
  persist?: string,
) {
  const worker = {
    name: "worker",
    modules: modulesOf(`dist/test-${build}`),
    modulesRoot: ".",
    compatibilityDate,
    compatibilityFlags: ["nodejs_compat"],
    bindings,
    durableObjects: { STORE: { className: "Store", useSQLite: true } },
    serviceBindings: { EMAIL: "mail" },
    ratelimits: { PUBLIC_LIMIT: { namespace_id: "1", simple: { limit: 5, period: 60 } } },
    outboundService: answer,
  };
  const mail = { name: "mail", modules: true, compatibilityDate, script: MAIL, outboundService: answer };
  const storage = persist ? { resourcePersistencePath: persist } : {};
  return new Miniflare(convertV4MiniflareOptions({ workers: [worker, mail], ...storage } as any));
}
