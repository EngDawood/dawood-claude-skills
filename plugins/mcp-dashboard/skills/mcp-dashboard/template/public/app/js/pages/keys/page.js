import { api } from "../../api.js";
import { button, card } from "../../ui.js";
import { editKey } from "./edit.js";
import { keyTable } from "./table.js";

export async function keys({ meta }) {
  const none = { accounts: [] };
  const [{ keys: all }, { accounts }] = await Promise.all([
    api("/api/keys"),
    meta.connector ? api("/api/accounts") : none,
  ]);
  return {
    title: "API keys",
    text: meta.connector ? "Each key reaches only the accounts you choose." : "Keys that can use this server.",
    actions: [button("New key", () => editKey(null, accounts, meta), "primary")],
    content: [card(keyTable(all, accounts, meta))],
  };
}
