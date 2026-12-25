#!/usr/bin/env node
// Copies the template into a new project folder. Run with --help for the options.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fail, readOptions } from "./options.mjs";

const FILLED_IN = ["package.json", "wrangler.jsonc", "README.md", "src/config.ts", "public/app/index.html"];
const LEFT_OUT = /[\\/](node_modules|dist|\.wrangler)([\\/]|$)/;
const EXAMPLE = /[\\/]src[\\/]service[\\/]/;
const skill = join(dirname(fileURLToPath(import.meta.url)), "..");

const o = readOptions();
const dir = resolve(o.dir);
if (existsSync(dir) && readdirSync(dir).some((f) => f !== ".git")) {
  fail(`${dir} is not empty; see references/existing-worker.md for adding the dashboard to a project`);
}
mkdirSync(dir, { recursive: true });

function copy(from, leaveOut) {
  const filter = (path) => ![LEFT_OUT, leaveOut].some((pattern) => pattern?.test(path.slice(skill.length)));
  cpSync(join(skill, from), dir, { recursive: true, filter });
}
if (o.accounts === "yes") {
  copy("template");
} else {
  copy("template", EXAMPLE);
  copy("template-no-accounts");
}
renameSync(join(dir, "gitignore"), join(dir, ".gitignore"));
renameSync(join(dir, "dev.vars.example"), join(dir, ".dev.vars.example"));

/** The rate limit's id has to be unique in a Cloudflare account, so it follows from the name. */
const hash = createHash("sha256").update(o.name).digest("hex").slice(0, 8);
const values = {
  ...{ NAME: o.name, TITLE: o.title, PREFIX: o.prefix, EMAILS: o.emails, FROM: o.from },
  LIMIT_ID: String(100_000 + (parseInt(hash, 16) % 900_000_000)),
};
for (const file of FILLED_IN) {
  const path = join(dir, file);
  const text = readFileSync(path, "utf8");
  writeFileSync(
    path,
    text.replace(/__([A-Z_]+?)__/g, (all, name) => values[name] ?? all),
  );
}
console.log(`Created ${o.title} in ${dir}

Next: cd ${dir} && npm install && cp .dev.vars.example .dev.vars && npm run check`);
