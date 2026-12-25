// Bundles the worker before the tests, as Wrangler does for a deploy: with the
// real service, and with stand-ins that do and do not connect accounts.
import { execFileSync } from "node:child_process";

export default function setup() {
  const build = (name: string, ...args: string[]) =>
    execFileSync("npx", ["wrangler", "deploy", "--dry-run", "--outdir", `dist/test-${name}`, ...args], {
      env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true" },
      stdio: "pipe", // on failure the error shows what Wrangler said
    });
  build("real");
  build("accounts", "--alias", "#service:./test/fakes/accounts.ts");
  build("no-accounts", "--alias", "#service:./test/fakes/no-accounts.ts");
}
