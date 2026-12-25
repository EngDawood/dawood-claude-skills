// EXAMPLE: replace with your service. The rest of the worker reads only these three exports.
export { connector } from "./connector.ts";
export { tools } from "./tools.ts";

/** Sent to every MCP client on connect: what the server is for and how to choose between its tools. */
export const instructions =
  "GitHub through the user's own connected accounts. Call accounts_list first when several accounts could fit, and pass `account` on every write.";
