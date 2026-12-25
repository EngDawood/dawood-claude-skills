import { api } from "../api.js";
import { usageChart } from "../chart.js";
import { go } from "../main.js";
import { button, card, cardHead, count, empty, h, name, select, table } from "../ui.js";

const RANGES = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]];

export async function usage({ meta, query }) {
  const [{ keys }, { accounts }] = await Promise.all([api("/api/keys"), meta.connector ? api("/api/accounts") : { accounts: [] }]);
  const filter = (label, param, options, fallback = "") => select(options, query[param] ?? fallback, { "aria-label": label, onchange: (ev) => {
    const next = { ...query, [param]: ev.currentTarget.value };
    go(`#/usage?${new URLSearchParams(Object.entries(next).filter(([, v]) => v))}`);
  } });
  const names = {
    keys: new Map([["admin", "Admin token"], ...keys.map((k) => [k.id, k.name])]),
    accounts: new Map(accounts.map((a) => [a.id, a.name])),
  };
  return {
    title: "Usage",
    text: "Tool calls made through this server. Days are in UTC.",
    content: [
      h("div", { className: "filters" },
        filter("Period", "days", RANGES, "30"),
        filter("API key", "key", [["", "All API keys"], ...names.keys]),
        meta.connector && filter("Account", "account", [["", "All accounts"], ...names.accounts])),
      ...(await usagePanel({ days: "30", ...query }, meta, names)),
    ],
  };
}

/** Chart and tables of the calls that match `query`; also part of an account's page. */
export async function usagePanel(query, meta, names) {
  const u = await api(`/api/usage?${new URLSearchParams(query)}`);
  const ok = u.days.reduce((n, d) => n + d.ok, 0), errors = u.days.reduce((n, d) => n + d.errors, 0);
  if (!ok && !errors) return [card(empty("No requests in this period", "Calls show up here as soon as a client uses a key."))];
  const tile = (label, value) => h("div", {}, h("div", { className: "muted" }, label), h("div", { className: "tile-value" }, value));
  const list = u.days.filter((d) => d.ok + d.errors).reverse().map((d) => [d.day, count(d.ok), count(d.errors)]);
  const daily = h("div", { hidden: true }, table(["Day", "#Successful", "#Failed"], list, false));
  const by = (title, head, rows, label) => rows.length > 0 && card(cardHead(title), table([head, "#Successful", "#Failed"], rows.map((r) => [label(r.id), count(r.ok), count(r.errors)]), false));
  const titles = new Map(meta.tools.map((t) => [t.name, t.title]));
  return [
    card(cardHead("Requests per day", "", button("Show as table", (b) => {
        daily.hidden = !daily.hidden;
        b.textContent = daily.hidden ? "Show as table" : "Hide table";
      }, "small ghost")),
      h("div", { className: "tiles" }, tile("Requests", count(ok + errors)), tile("Failed", count(errors)), tile("Success rate", `${Math.floor((ok / (ok + errors)) * 100)}%`)),
      h("div", { className: "legend" }, h("span", { className: "ok" }, "Successful"), h("span", { className: "failed" }, "Failed")),
      usageChart(u.days), daily),
    by("By tool", "Tool", u.tools, (id) => h("div", {}, titles.get(id) ?? id, h("div", { className: "muted small mono" }, id))),
    names && !query.key && by("By API key", "API key", u.keys, (id) => name(names.keys.get(id) ?? "Deleted key")),
    names && meta.connector && !query.account && by("By account", "Account", u.accounts, (id) => name(names.accounts.get(id) ?? "Deleted account")),
  ];
}
