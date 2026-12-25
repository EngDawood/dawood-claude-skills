// EXAMPLE: replace with your service. The rest of the worker reads only these four exports.
import type { Connector } from "../core/connector.ts";
import type { Landing } from "../core/landing.ts";

/** This service connects no accounts, so the dashboard has no Accounts page. */
export const connector: Connector | null = null;
export { tools } from "./tools/index.ts";

/** Sent to every MCP client on connect: what the server is for and how to choose between its tools. */
export const instructions = "Looks up domain names. Use dns_lookup for the records of a host.";

export const landing: Landing = {
  headline: "DNS answers for your AI tools",
  text: "Look up the public DNS records of any host name from Claude and other MCP clients.",
  showTools: true,
  loop: {
    label: "Works with",
    items: ["Claude", "Claude Code", "Cursor", "VS Code", "Your own scripts"].map((name) => ({ name })),
  },
};
