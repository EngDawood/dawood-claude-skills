import { api } from "../../api.js";
import { ago, badge, button, copyButton, count, date, empty, h, link, name, switchBox, table } from "../../ui.js";
import { editKey } from "./edit.js";

const DAY = 86_400_000;

function expiry({ expiresAt }) {
  if (!expiresAt) return h("span", { className: "muted" }, "Never");
  const days = (new Date(expiresAt) - Date.now()) / DAY;
  if (days <= 0) return badge("Expired", "bad");
  return days < 7 ? badge(date(expiresAt), "warn") : date(expiresAt);
}

function title(k) {
  const lastUsed = `Last used: ${ago(k.lastUsedAt).toLowerCase()}`;
  const details = [h("span", { className: "mono" }, k.token), h("br"), lastUsed];
  return h("div", {}, name(k.name, "strong"), h("div", { className: "muted small" }, details));
}

function accountBadges(k, accounts) {
  const own = k.accountIds.map((id) => accounts.find((a) => a.id === id)).filter(Boolean);
  return h(
    "div",
    { className: "row" },
    own.map((a) => badge(name(a.name))),
  );
}

function row(k, accounts, meta) {
  const failed = k.errors30d ? ` (${count(k.errors30d)} failed)` : "";
  const enable = (enabled) => api(`/api/keys/${k.id}`, "PATCH", { enabled });
  const copy = copyButton(() => api(`/api/keys/${k.id}/token`).then((r) => r.token));
  const edit = button("Edit", () => editKey(k, accounts, meta), "small");
  return [
    title(k),
    ...(meta.connector ? [accountBadges(k, accounts)] : []),
    k.access === "read" ? "Read only" : "Read and write",
    expiry(k),
    link(count(k.requests30d) + failed, `#/usage?key=${k.id}`),
    switchBox(k.enabled, `Enable ${k.name}`, enable),
    h("div", { className: "row end" }, copy, edit),
  ];
}

export function keyTable(keys, accounts, meta) {
  if (!keys.length) return empty("No API keys yet", "A key lets an MCP client or an app use this server.");
  const reach = meta.connector ? ["Accounts"] : [];
  const columns = ["Name", ...reach, "Access", "Expires", "#Requests, 30 days", "Enabled", ""];
  return table(
    columns,
    keys.map((k) => row(k, accounts, meta)),
  );
}
