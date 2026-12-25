import { badge } from "../../ui.js";

export function statusBadge(account) {
  if (!account.enabled) return badge("Disabled");
  if (account.status === "failed") return badge("Needs new credentials", "bad");
  return account.status === "ok" ? badge("Working", "good") : badge("Not tested");
}

/** Its name at the service, when it goes by another one here. */
export const otherName = (account) => (account.label !== account.name && account.label) || "";
