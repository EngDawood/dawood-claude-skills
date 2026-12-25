import { connector, tools } from "#service";
import { config } from "../config.ts";
import { esc, firstSentence } from "./html.ts";
import type { HomeState } from "./page.ts";

/** How to add the server; without a key when some tools are public. */
export function connectCard({ origin, publicTools }: HomeState): string {
  const add = `claude mcp add --transport http ${esc(config.name)} \\\n  ${esc(origin)}/mcp`;
  const withKey = ` \\\n  --header "Authorization: Bearer <mark>your API key</mark>"`;
  const open = publicTools.length > 0;
  return `<div class="connect">
      <p class="muted">Add it to Claude Code${open ? ", no key needed for the public tools" : ""}</p>
      <pre>${add}${open ? "" : withKey}</pre>
    </div>`;
}

const item = (title: string, text: string, mark = "") =>
  `<li><h3>${esc(title)}${mark}</h3><p class="muted">${esc(text)}</p></li>`;

export function toolList({ publicTools }: HomeState): string {
  const mark = (name: string) => (publicTools.includes(name) ? ` <span class="badge good">Public</span>` : "");
  const items = tools.map((t) => item(t.title, firstSentence(t.description), mark(t.name)));
  return `<section>
    <h2>What it can do</h2>
    <ul class="tools">${items.join("")}</ul>
  </section>`;
}

export function startSteps(): string {
  const reach = connector ? "Choose the accounts it reaches, read-only or not," : "Choose whether it is read-only,";
  const steps = [
    item("Log in", "Only people on this server's list can."),
    connector &&
      item(`Connect a ${connector.noun}`, "Its credentials are stored encrypted. Connect as many as you need."),
    item("Create an API key", `${reach} and when it expires.`),
    item("Add it to your client", "The Connect page has the steps for Claude and other MCP clients."),
  ];
  return `<section>
    <h2>How to start</h2>
    <ol class="steps">${steps.filter(Boolean).join("")}</ol>
  </section>`;
}
