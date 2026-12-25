import { api } from "../../api.js";
import { render } from "../../router.js";
import { button, card, count, empty, h, link, name, switchBox, table } from "../../ui.js";
import { connectAccount } from "./credentials.js";
import { otherName, statusBadge } from "./status.js";

const COLUMNS = ["Name", "Status", "#Requests, 30 days", "#Failed", "Enabled"];

function row(a) {
  const enable = async (enabled) => {
    await api(`/api/accounts/${a.id}`, "PATCH", { enabled });
    render();
  };
  const label = otherName(a);
  return [
    h(
      "div",
      {},
      link(name(a.name), `#/accounts/${a.id}`, "strong"),
      label && h("div", { className: "muted small" }, name(label)),
    ),
    statusBadge(a),
    count(a.requests30d),
    count(a.errors30d),
    switchBox(a.enabled, `Enable ${a.name}`, enable),
  ];
}

export async function accountList({ meta }) {
  const { accounts } = await api("/api/accounts");
  const connect = () => button("Connect account", () => connectAccount(meta), "primary");
  const none = () =>
    empty(`No ${meta.connector.noun} yet`, "Connect the first one to get an API key for it.", connect());
  return {
    title: "Accounts",
    text: "Each account gets an API key of its own. One key can also use several accounts.",
    actions: [connect()],
    content: [card(accounts.length ? table(COLUMNS, accounts.map(row)) : none())],
  };
}
