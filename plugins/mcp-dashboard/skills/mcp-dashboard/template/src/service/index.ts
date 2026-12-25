// EXAMPLE: replace with your service. The rest of the worker reads only these four exports.
import type { Landing } from "../core/landing.ts";

export { connector } from "./connector.ts";
export { tools } from "./tools/index.ts";

/** Sent to every MCP client on connect: what the server is for and how to choose between its tools. */
export const instructions =
  "GitHub through the user's own connected accounts. " +
  "Call accounts_list first when several accounts could fit, and pass `account` on every write.";

export const landing: Landing = {
  headline: "Your GitHub accounts, ready for Claude",
  text:
    "Let Claude and other MCP clients list repositories and open issues for you, " +
    "with keys that reach only the accounts you choose.",
  showTools: true,
  loop: {
    label: "Works with",
    items: ["Claude", "Claude Code", "Cursor", "VS Code", "Your own scripts"].map((name) => ({ name })),
  },
};
