import { api } from "../api.js";
import { go, render } from "../main.js";
import { ago, badge, button, card, cardHead, confirmDialog, count, date, dialog, empty, field, h, input, link, name, secret, switchBox, table, toast } from "../ui.js";
import { editKey, keyTable } from "./keys.js";
import { usagePanel } from "./usage.js";

export const statusBadge = (a) =>
  !a.enabled ? badge("Disabled")
  : a.status === "failed" ? badge("Needs new credentials", "bad")
  : a.status === "ok" ? badge("Working", "good")
  : badge("Not tested");

export async function accounts({ id, meta, query }) {
  if (id) return account(id, meta, query);
  const { noun } = meta.connector;
  const { accounts: all } = await api("/api/accounts");
  const add = () => connectAccount(meta);
  return {
    title: "Accounts",
    text: "Each account gets an API key of its own. One key can also use several accounts.",
    actions: [button("Connect account", add, "primary")],
    content: [card(all.length
      ? table(["Name", "Status", "#Requests, 30 days", "#Failed", "Enabled"], all.map((a) => [
          h("div", {}, link(name(a.name), `#/accounts/${a.id}`, "strong"), a.label && a.label !== a.name && h("div", { className: "muted small" }, name(a.label))),
          statusBadge(a), count(a.requests30d), count(a.errors30d),
          switchBox(a.enabled, `Enable ${a.name}`, async (enabled) => { await api(`/api/accounts/${a.id}`, "PATCH", { enabled }); render(); }),
        ]))
      : empty(`No ${noun} yet`, "Connect the first one to get an API key for it.", button("Connect account", add, "primary")))],
  };
}

function credentialFields({ fields, help }) {
  const inputs = fields.map((f) => [f, input({ className: "mono", placeholder: f.placeholder, required: !f.optional })]);
  return {
    content: [h("p", { className: "muted" }, help), inputs.map(([f, el]) => field(f.optional ? `${f.label} (optional)` : f.label, el, f.help))],
    read: () => Object.fromEntries(inputs.map(([f, el]) => [f.name, el.value])),
  };
}

function connectAccount(meta) {
  const form = credentialFields(meta.connector);
  const label = input({ maxLength: 60, dir: "auto" });
  return dialog(`Connect ${meta.connector.noun}`, [form.content, field("Name (optional)", label, "How you and your MCP clients call it. By default its own name.")],
    "Connect", async () => {
      const { account: a } = await api("/api/accounts", "POST", { name: label.value, credentials: form.read() });
      if (a.status === "ok") toast(`${a.name} is connected`); else toast(`Saved, but it could not be tested: ${a.lastError}`, "err");
      go(`#/accounts/${a.id}`);
    });
}

function replaceCredentials(a, meta) {
  const form = credentialFields(meta.connector);
  return dialog(`New credentials for ${a.name}`, form.content, "Save", async () => {
    const { account: fresh } = await api(`/api/accounts/${a.id}`, "PATCH", { credentials: form.read() });
    if (fresh.status === "ok") toast("New credentials saved and working"); else toast(`Saved, but they could not be tested: ${fresh.lastError}`, "err");
    render();
  });
}

function quotaCard(a) {
  const body = h("div", { className: "quota" }, h("p", { className: "muted" }, "Loading…"));
  api(`/api/accounts/${a.id}/quota`).then(({ quota }) => body.replaceChildren(...quota.map((q) =>
    h("div", {}, h("div", { className: "row between" }, q.label, h("span", { className: "muted" }, `${count(q.used)} of ${count(q.limit)}`)),
      h("meter", { min: 0, max: q.limit, value: q.used, high: q.limit * 0.8, optimum: 0, "aria-label": q.label }),
      q.resetsAt && h("p", { className: "muted small" }, `Resets ${new Date(q.resetsAt).toLocaleString()}`)))))
    .catch((e) => body.replaceChildren(h("p", { className: "muted" }, e.message)));
  return card(cardHead("Limits at the service", "What this account has used, as the service reports it, including use outside this worker."), body);
}

async function account(id, meta, query) {
  const path = `/api/accounts/${id}`;
  const [{ account: a }, { keys }, { accounts: all }, usage] = await Promise.all([
    api(path), api("/api/keys"), api("/api/accounts"), usagePanel({ days: query.days || "30", account: id }, meta),
  ]);
  let loaded;
  const load = (field) => async () => (loaded ??= (await api(`${path}/credentials`)).credentials)[field];
  const rename = () => {
    const label = input({ value: a.name, maxLength: 60, required: true, dir: "auto" });
    return dialog("Rename account", field("Name", label, "MCP clients choose the account by this name."), "Save", async () => { await api(path, "PATCH", { name: label.value }); render(); });
  };
  return {
    title: a.name,
    text: a.label && a.label !== a.name ? a.label : "",
    back: ["#/accounts", "Accounts"],
    actions: [
      button("Test", async () => {
        const { result } = await api(`${path}/test`, "POST");
        if (result.status === "ok") toast(`Working: ${result.label}`); else toast(result.error, "err");
        render();
      }),
      button("Rename", rename),
      button("Delete", () => confirmDialog(`Delete ${a.name}?`, "Its credentials are removed, and so are the API keys that only work with this account.", "Delete account", async () => {
        await api(path, "DELETE"); toast("Account deleted"); go("#/accounts");
      }), "danger-ghost"),
    ],
    content: [
      a.status === "failed" && h("div", { className: "alert" }, h("div", {}, h("strong", {}, "This account stopped working"), h("p", {}, a.lastError)), button("Replace credentials", () => replaceCredentials(a, meta), "primary")),
      card(cardHead("Credentials", "Stored encrypted. Anyone who has them can act as this account.", button("Replace", () => replaceCredentials(a, meta))),
        meta.connector.fields.map((f) => secret(f.label, "••••••••••••", load(f.name))),
        h("p", { className: "muted small facts" }, statusBadge(a), `Last status change ${ago(a.checkedAt).toLowerCase()}. Connected ${date(a.createdAt)}.`)),
      card(cardHead("API keys", "Keys that can use this account.", button("New key", () => editKey(null, all, meta, [id]))),
        keyTable(keys.filter((k) => k.accountIds.includes(id)), all, meta)),
      meta.connector.quota && a.status !== "failed" && quotaCard(a),
      ...usage,
    ],
  };
}
