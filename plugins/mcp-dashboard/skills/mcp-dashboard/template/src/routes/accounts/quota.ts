import { connector } from "#service";
import { type Handler, json } from "../../core/router.ts";
import { openCredentials } from "./shared.ts";

/** The account's own limits, as the service reports them. */
export const showQuota: Handler = async (c) => {
  const credentials = await openCredentials(c);
  return json({ quota: (await connector!.quota?.(credentials, c.env)) ?? [] });
};
