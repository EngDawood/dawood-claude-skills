#!/usr/bin/env node
// Copies the template into a new project folder. Run with --help for the options.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HELP = `Usage: node scaffold.mjs --name my-mcp --dir ./my-mcp --accounts yes|no [options]

  --name      worker name: lowercase letters, digits and dashes
  --dir       new or empty folder for the project
  --accounts  yes: the service has accounts to connect; no: it has none
  --title     name shown to people (default: from --name)
  --prefix    start of every API key, 2 to 8 lowercase letters or digits (default: from --name)
  --emails    who can log in, comma separated (default: none, login by ADMIN_TOKEN only)
  --from      sender of login codes, on a domain enabled for Cloudflare Email Sending
`;
const fail = (message) => { console.error(`${message}\n\n${HELP}`); process.exit(1); };

const string = { type: "string" };
let o;
try {
  o = parseArgs({ options: { name: string, dir: string, accounts: string, title: string, prefix: string, emails: string, from: string, help: { type: "boolean" } } }).values;
} catch (e) { fail(e.message); }
if (o.help) { console.log(HELP); process.exit(0); }

if (!/^[a-z][a-z0-9-]{1,53}$/.test(o.name ?? "")) fail("--name is missing or not valid");
if (!o.dir) fail("--dir is missing");
if (!["yes", "no"].includes(o.accounts)) fail("--accounts must be yes or no");
const prefix = o.prefix ?? o.name.replace(/[^a-z0-9]/g, "").slice(0, 4);
if (!/^[a-z0-9]{2,8}$/.test(prefix)) fail("--prefix is not valid");
const title = o.title ?? o.name.split("-").filter(Boolean)
  .map((w) => (/^(mcp|api|ai|dns|url|pdf|seo|sms|x)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
if (/["\\<>&\n]/.test(title)) fail("--title must not contain quotes, backslashes, <, > or &");
const emails = (o.emails ?? "").split(",").map((e) => e.trim()).filter(Boolean);
for (const e of [...emails, ...(o.from ? [o.from] : [])]) if (!/^[^\s@"\\]+@[^\s@"\\]+$/.test(e)) fail(`not an email address: ${e}`);
if (emails.length && !o.from) fail("--from is needed together with --emails");

const dir = resolve(o.dir);
if (existsSync(dir) && readdirSync(dir).some((f) => f !== ".git")) fail(`${dir} is not empty; see references/existing-worker.md for adding the dashboard to a project`);
const skill = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(dir, { recursive: true });
const skip = /[\\/](node_modules|dist|\.wrangler)([\\/]|$)/;
const copy = (from) => cpSync(join(skill, from), dir, { recursive: true, filter: (f) => !skip.test(f.slice(skill.length)) });
copy("template");
if (o.accounts === "no") {
  copy("template-no-accounts");
  rmSync(join(dir, "src/service/connector.ts"));
}
renameSync(join(dir, "gitignore"), join(dir, ".gitignore"));
renameSync(join(dir, "dev.vars.example"), join(dir, ".dev.vars.example"));

const values = { __NAME__: o.name, __TITLE__: title, __PREFIX__: prefix, __EMAILS__: emails.join(", "), __FROM__: o.from ?? "" };
for (const file of ["package.json", "wrangler.jsonc", "README.md", "src/config.ts", "public/app/index.html"]) {
  const path = join(dir, file);
  writeFileSync(path, readFileSync(path, "utf8").replace(/__(NAME|TITLE|PREFIX|EMAILS|FROM)__/g, (m) => values[m]));
}
console.log(`Created ${title} in ${dir}

Next: cd ${dir} && npm install && cp .dev.vars.example .dev.vars && npm run check`);
