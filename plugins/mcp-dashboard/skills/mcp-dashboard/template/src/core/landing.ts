// The public home page. Drawn here rather than in the browser, so that it can
// greet people who are logged in, and always lists the tools that exist.
import { connector, landing, tools } from "#service";
import { config } from "../config.ts";
import type { Env } from "../env.ts";
import { emailLoginReady, isManager } from "./auth.ts";

const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store", // differs once logged in
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

const esc = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Tool descriptions are written for models; people get the first sentence. */
const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? text;

export async function landingPage(req: Request, env: Env): Promise<Response> {
  const loggedIn = await isManager(req, env);
  const endpoint = `${new URL(req.url).origin}/mcp`;
  const byEmail = emailLoginReady(env);

  const buttons = loggedIn
    ? `<a class="btn primary" href="/app/">Open dashboard</a>`
    : [
        byEmail && `<a class="btn primary" href="/app/">Log in with email</a>`,
        `<a class="btn${byEmail ? "" : " primary"}" href="/app/?login=token">Log in with admin token</a>`,
      ].filter(Boolean).join("");

  const steps = [
    ["Log in", "Only people on this server's list can."],
    ...(connector ? [[`Connect a ${connector.noun}`, "Its credentials are stored encrypted. Connect as many as you need."]] : []),
    ["Create an API key", connector ? "Choose the accounts it reaches, read-only or not, and when it expires." : "Choose whether it is read-only, and when it expires."],
    ["Add it to your client", "The Connect page has the steps for Claude and other MCP clients."],
  ];

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(config.title)}: ${esc(landing.headline)}</title>
<meta name="description" content="${esc(landing.text)}">
<link rel="icon" href="/app/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app/styles.css">
<link rel="stylesheet" href="/app/landing.css">
<script src="/app/js/theme.js"></script>
</head>
<body class="landing">
<header>
  <a class="brand" href="/"><img src="/app/icon.svg" alt="" width="28" height="28">${esc(config.title)}</a>
  <a class="btn" href="/app/">${loggedIn ? "Open dashboard" : "Log in"}</a>
</header>
<main>
  <section class="hero">
    <div>
      <h1>${esc(landing.headline)}</h1>
      <p class="lead">${esc(landing.text)}</p>
      <div class="row">${buttons}</div>
    </div>
    <div class="connect">
      <p class="muted">Add it to Claude Code</p>
      <pre>claude mcp add --transport http ${esc(config.name)} \\
  ${esc(endpoint)} \\
  --header "Authorization: Bearer <mark>your API key</mark>"</pre>
    </div>
  </section>
${landing.showTools ? `  <section>
    <h2>What it can do</h2>
    <ul class="tools">
${tools.map((t) => `      <li><h3>${esc(t.title)}</h3><p class="muted">${esc(firstSentence(t.description))}</p></li>`).join("\n")}
    </ul>
  </section>
` : ""}  <section>
    <h2>How to start</h2>
    <ol class="steps">
${steps.map(([title, text]) => `      <li><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p></li>`).join("\n")}
    </ol>
  </section>
</main>
</body>
</html>
`;
  return new Response(html, { headers: HEADERS });
}
