// Reads and checks the options of scaffold.mjs.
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
const NAMES = ["name", "dir", "accounts", "title", "prefix", "emails", "from"];
const ACRONYM = /^(mcp|api|ai|dns|url|pdf|seo|sms|x)$/;
const EMAIL = /^[^\s@"\\]+@[^\s@"\\]+$/;

export function fail(message) {
  console.error(`${message}\n\n${HELP}`);
  process.exit(1);
}

function parse() {
  const options = Object.fromEntries(NAMES.map((name) => [name, { type: "string" }]));
  try {
    return parseArgs({ options: { ...options, help: { type: "boolean" } } }).values;
  } catch (e) {
    return fail(e.message);
  }
}

const capital = (word) => (ACRONYM.test(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1));

export function readOptions() {
  const { help, name = "", dir, accounts, from = "", ...given } = parse();
  if (help) {
    console.log(HELP);
    process.exit(0);
  }
  if (!/^[a-z][a-z0-9-]{1,53}$/.test(name)) fail("--name is missing or not valid");
  if (!dir) fail("--dir is missing");
  if (!["yes", "no"].includes(accounts)) fail("--accounts must be yes or no");
  const prefix = given.prefix ?? name.replace(/[^a-z0-9]/g, "").slice(0, 4);
  if (!/^[a-z0-9]{2,8}$/.test(prefix)) fail("--prefix is not valid");
  const title = given.title ?? name.split("-").filter(Boolean).map(capital).join(" ");
  if (/["\\<>&\n]/.test(title)) fail("--title must not contain quotes, backslashes, <, > or &");
  const emails = (given.emails ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  const wrong = [...emails, from].find((e) => e && !EMAIL.test(e));
  if (wrong) fail(`not an email address: ${wrong}`);
  if (emails.length && !from) fail("--from is needed together with --emails");
  return { name, dir, accounts, prefix, title, emails: emails.join(", "), from };
}
