// EXAMPLE: replace with your service. The rest of the worker reads only these three exports.
import type { Connector } from "../core/service.ts";

/** This service connects no accounts, so the dashboard has no Accounts page. */
export const connector: Connector | null = null;
export { tools } from "./tools.ts";

/** Sent to every MCP client on connect: what the server is for and how to choose between its tools. */
export const instructions = "Looks up domain names. Use dns_lookup for the records of a host.";
