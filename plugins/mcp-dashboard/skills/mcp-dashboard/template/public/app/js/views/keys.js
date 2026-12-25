import { api } from "../api.js";
import { render } from "../main.js";
import { ago, badge, button, card, codeBlock, confirmDialog, copy, count, date, dialog, empty, field, h, input, link, name, select, switchBox, table, toast } from "../ui.js";
import { mcpConfig } from "./connect.js";

const accountsOf = async (meta) => (meta.connector ? (await api("/api/accounts")).accounts : []);

export async function keys({ meta }) {
  const [{ keys: all }, accounts] = await Promise.all([api("/api/keys"), accountsOf(meta)]);
  return {
    title: "API keys",
    text: meta.connector ? "Each key reaches only the accounts you choose." : "Keys that can use this server.",
    actions: [button("New key", () => editKey(null, accounts, meta), "primary")],
    content: [card(keyTable(all, accounts, meta))],
  };
}

function expiry(k) {
  if (!k.expiresAt) return h("span", { className: "muted" }, "Never");
  const days = (new Date(k.expiresAt) - Date.now()) / 86_400_000;
  return days <= 0 ? badge("Expired", "bad") : days < 7 ? badge(date(k.expiresAt), "warn") : date(k.expiresAt);
}

export function keyTable(keys, accounts, meta) {
  if (!keys.length) return empty("No API keys yet", "A key lets an MCP client or an app use this server.");
  return table(["Name", meta.connector && "Accounts", "Access", "Expires", "#Requests, 30 days", "Enabled", ""].filter((t) => t !== null && t !== false), keys.map((k) => [
    h("div", {}, name(k.name, "strong"), h("div", { className: "muted small" }, h("span", { className: "mono" }, k.token), h("br"), `Last used: ${ago(k.lastUsedAt).toLowerCase()}`)),
    ...(meta.connector ? [h("div", { className: "row" }, k.accountIds.map((id) => accounts.find((a) => a.id === id)).filter(Boolean).map((a) => badge(name(a.name))))] : []),
    k.access === "read" ? "Read only" : "Read and write",
    expiry(k),
    link(`${count(k.requests30d)}${k.errors30d ? ` (${count(k.errors30d)} failed)` : ""}`, `#/usage?key=${k.id}`),
    switchBox(k.enabled, `Enable ${k.name}`, async (enabled) => { await api(`/api/keys/${k.id}`, "PATCH", { enabled }); }),
    h("div", { className: "row end" },
      button("Copy", () => copy(api(`/api/keys/${k.id}/token`).then((r) => r.token)), "small"),
      button("Edit", () => editKey(k, accounts, meta), "small")),
  ]));
}

/** The key itself and how to use it, after it was made. */
const showToken = (title, token, meta) => dialog(title, [
  field("API key", input({ value: token, readOnly: true, className: "mono" })),
  h("p", { className: "strong" }, "Config for MCP clients"),
  codeBlock(mcpConfig(meta, token)),
  h("p", { className: "muted small" }, "The Connect page has the steps for each client."),
]);

const endOfDay = (day) => (day ? new Date(`${day}T23:59:59`).toISOString() : null);
const localDay = (d) => new Date(d - new Date(d).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

/** Creates a key, or edits `key`. `chosen` are the accounts ticked at first. */
export function editKey(key, accounts, meta, chosen = key?.accountIds ?? (accounts.length === 1 ? [accounts[0].id] : [])) {
  if (meta.connector && !accounts.length) return toast("Connect an account first", "err");
  const label = input({ value: key?.name ?? "", required: true, maxLength: 60, placeholder: "e.g. Claude on my phone", dir: "auto" });
  const access = select([["write", "Read and write"], ["read", "Read only"]], key?.access ?? "write");
  const expires = input({ type: "date", value: key?.expiresAt ? localDay(new Date(key.expiresAt)) : "" });
  const oldExpiry = expires.value;
  const boxes = accounts.map((a) => h("input", { type: "checkbox", value: a.id, checked: chosen.includes(a.id), onchange: () => options() }));
  const first = select([["", ""]], "");
  const defaultField = field("Default account", first, "Used when a request names no account.");
  const options = () => {
    const ticked = accounts.filter((_, i) => boxes[i].checked), before = first.value || chosen[0];
    first.replaceChildren(...ticked.map((a) => h("option", { value: a.id }, a.name)));
    first.value = ticked.some((a) => a.id === before) ? before : ticked[0]?.id ?? "";
    defaultField.hidden = ticked.length < 2;
  };
  options();

  const content = [
    field("Name", label),
    meta.connector && h("fieldset", {}, h("legend", {}, "Accounts"), accounts.map((a, i) => h("label", { className: "check" }, boxes[i], name(a.name), !a.enabled && badge("Disabled")))),
    meta.connector && defaultField,
    h("div", { className: "cols" }, field("Access", access, "Read-only keys cannot see or run tools that change something."), field("Expires", expires, "Empty: never.")),
    key && h("div", { className: "row danger-zone" },
      button("Regenerate", (b) => { b.closest("dialog").close(); return regenerate(key, meta); }),
      button("Delete key", (b) => { b.closest("dialog").close(); return remove(key); }, "danger-ghost")),
  ];
  return dialog(key ? `Edit ${key.name}` : "New API key", content, key ? "Save" : "Create key", async () => {
    const body = { name: label.value, access: access.value };
    // An unchanged date is left out: a key that has expired can still be renamed.
    if (!key || expires.value !== oldExpiry) body.expiresAt = endOfDay(expires.value);
    if (meta.connector) {
      const ids = boxes.filter((b) => b.checked).map((b) => b.value);
      body.accountIds = [...ids].sort((a, b) => (b === first.value) - (a === first.value));
    }
    const made = await api(key ? `/api/keys/${key.id}` : "/api/keys", key ? "PATCH" : "POST", body);
    if (key) toast("Saved"); else showToken("API key created", made.token, meta);
    render();
  });
}

const regenerate = (key, meta) => confirmDialog(`Regenerate ${key.name}?`, "The current key stops working at once. Every app that uses it needs the new one.", "Regenerate", async () => {
  const { token } = await api(`/api/keys/${key.id}/regenerate`, "POST");
  showToken("New API key", token, meta);
  render();
});

const remove = (key) => confirmDialog(`Delete ${key.name}?`, "Apps that use this key stop working at once.", "Delete key", async () => {
  await api(`/api/keys/${key.id}`, "DELETE");
  toast("Key deleted");
  render();
});
