import { api } from "../../api.js";
import { go } from "../../router.js";
import { h, select } from "../../ui.js";
import { usagePanel } from "./panel.js";

const RANGES = [
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
];

/** A filter that is kept in the URL. */
function filter(label, param, options, query, fallback = "") {
  const change = (ev) => {
    const next = Object.entries({ ...query, [param]: ev.currentTarget.value }).filter(([, v]) => v);
    go(`#/usage?${new URLSearchParams(next)}`);
  };
  return select(options, query[param] ?? fallback, { "aria-label": label, onchange: change });
}

const idAndName = ({ id, name }) => [id, name];

export async function usage({ meta, query }) {
  const none = { accounts: [] };
  const [{ keys }, { accounts }] = await Promise.all([api("/api/keys"), meta.connector ? api("/api/accounts") : none]);
  const names = {
    keys: new Map([["admin", "Admin token"], ["public", "Public, without a key"], ...keys.map(idAndName)]),
    accounts: new Map(accounts.map(idAndName)),
  };
  const filters = [
    filter("Period", "days", RANGES, query, "30"),
    filter("API key", "key", [["", "All API keys"], ...names.keys], query),
    meta.connector && filter("Account", "account", [["", "All accounts"], ...names.accounts], query),
  ];
  return {
    title: "Usage",
    text: "Tool calls made through this server. Days are in UTC.",
    content: [
      h("div", { className: "filters" }, filters),
      ...(await usagePanel({ days: "30", ...query }, meta, names)),
    ],
  };
}
