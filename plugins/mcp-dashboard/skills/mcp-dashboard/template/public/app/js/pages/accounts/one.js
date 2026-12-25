import { api } from "../../api.js";
import { ago, alertBox, button, card, cardHead, date, h, secret } from "../../ui.js";
import { editKey } from "../keys/edit.js";
import { keyTable } from "../keys/table.js";
import { usagePanel } from "../usage/panel.js";
import { accountActions } from "./actions.js";
import { replaceCredentials } from "./credentials.js";
import { quotaCard } from "./quota.js";
import { otherName, statusBadge } from "./status.js";

function credentialsCard(a, meta) {
  let loaded; // fetched once, when a value is first shown or copied
  const load = () => (loaded ??= api(`/api/accounts/${a.id}/credentials`).then((r) => r.credentials));
  const values = meta.connector.fields.map((f) =>
    secret(f.label, "••••••••••••", () => load().then((all) => all[f.name])),
  );
  const facts = `Last status change ${ago(a.checkedAt).toLowerCase()}. Connected ${date(a.createdAt)}.`;
  const replace = button("Replace", () => replaceCredentials(a, meta));
  return card(
    cardHead("Credentials", "Stored encrypted. Anyone who has them can act as this account.", replace),
    values,
    h("p", { className: "muted small facts" }, statusBadge(a), facts),
  );
}

export async function accountPage({ id, meta, query }) {
  const [{ accounts }, { keys }, usage] = await Promise.all([
    api("/api/accounts"),
    api("/api/keys"),
    usagePanel({ days: query.days || "30", account: id }, meta),
  ]);
  const a = accounts.find((one) => one.id === id);
  if (!a) throw new Error("This account no longer exists.");
  const failed = a.status === "failed";
  const fix = button("Replace credentials", () => replaceCredentials(a, meta), "primary");
  const newKey = button("New key", () => editKey(null, accounts, meta, [id]));
  const own = keys.filter((k) => k.accountIds.includes(id));
  return {
    ...{ title: a.name, text: otherName(a), back: ["#/accounts", "Accounts"], actions: accountActions(a) },
    content: [
      failed && alertBox("This account stopped working", a.lastError, fix),
      credentialsCard(a, meta),
      card(cardHead("API keys", "Keys that can use this account.", newKey), keyTable(own, accounts, meta)),
      meta.connector.quota && !failed && quotaCard(a),
      ...usage,
    ],
  };
}
