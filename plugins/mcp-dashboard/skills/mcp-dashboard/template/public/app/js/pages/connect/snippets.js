// What to paste into each kind of client.
const endpoint = () => `${location.origin}/mcp`;

export function mcpConfig(meta, token) {
  const headers = token && { Authorization: `Bearer ${token}` };
  const server = { type: "http", url: endpoint(), headers: headers || undefined };
  return JSON.stringify({ mcpServers: { [meta.name]: server } }, null, 2);
}

const claudeCode = (meta, token) => {
  const add = `claude mcp add --transport http ${meta.name} ${endpoint()}`;
  return token ? `${add} --header "Authorization: Bearer ${token}"` : add;
};

const curl = (meta, token) =>
  [
    `curl ${location.origin}/v1/tools/${meta.tools[0]?.name ?? "tool"}`,
    `-H "Authorization: Bearer ${token}"`,
    `-H "Content-Type: application/json"`,
    `-d '{}'`,
  ].join(" \\\n  ");

export const CLIENTS = [
  { title: "Claude Code", text: "Run this once in a terminal.", make: claudeCode },
  {
    title: "Claude apps and other clients that only take a URL",
    text:
      "Add a custom connector with this URL. It contains the key, and URLs can end up in logs: " +
      "use a key made only for this client.",
    make: (_meta, token) => `${endpoint()}?token=${token}`,
  },
  {
    title: "Clients with a config file",
    text: "For example Cursor or VS Code. Some of them name the outer property differently.",
    make: mcpConfig,
  },
  {
    title: "Plain HTTP",
    text: "Every tool is also a POST request with its arguments as JSON. GET /v1/tools describes them.",
    make: curl,
  },
];

/** For the public tools. */
export const WITHOUT_KEY = [
  { title: "Claude Code", text: "Run this once in a terminal.", make: claudeCode },
  { title: "Clients that take a URL", text: "Add a custom connector with this URL.", make: endpoint },
];
