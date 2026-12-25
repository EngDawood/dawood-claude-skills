import { api } from "../../api.js";
import { card, cardHead, count, empty, h, name, table } from "../../ui.js";
import { dailyCard } from "./daily.js";

function countsBy(title, head, rows, label) {
  if (!rows.length) return null;
  const cells = rows.map((r) => [label(r.id), count(r.ok), count(r.errors)]);
  return card(cardHead(title), table([head, "#Successful", "#Failed"], cells, false));
}

/** Chart and tables of the calls that match `query`; also part of an account's page. */
export async function usagePanel(query, meta, names) {
  const usage = await api(`/api/usage?${new URLSearchParams(query)}`);
  if (!usage.tools.length) {
    return [card(empty("No requests in this period", "Calls show up here as soon as a client uses this server."))];
  }
  const titles = new Map(meta.tools.map((t) => [t.name, t.title]));
  const tool = (id) => h("div", {}, titles.get(id) ?? id, h("div", { className: "muted small mono" }, id));
  const key = (id) => name(names.keys.get(id) ?? "Deleted key");
  const account = (id) => (id ? name(names.accounts.get(id) ?? "Deleted account") : "No account");
  return [
    dailyCard(usage.days),
    countsBy("By tool", "Tool", usage.tools, tool),
    names && !query.key && countsBy("By API key", "API key", usage.keys, key),
    names && meta.connector && !query.account && countsBy("By account", "Account", usage.accounts, account),
  ];
}
