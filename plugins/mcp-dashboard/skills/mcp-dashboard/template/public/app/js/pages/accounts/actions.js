// The buttons at the top of an account's page.
import { api } from "../../api.js";
import { go, render } from "../../router.js";
import { button, confirmDialog, dialog, field, input, toast } from "../../ui.js";

async function test({ id }) {
  const { result } = await api(`/api/accounts/${id}/test`, "POST");
  if (result.status === "ok") toast(`Working: ${result.label}`);
  else toast(result.error, "err");
  render();
}

function rename({ id, name }) {
  const label = input({ value: name, maxLength: 60, required: true, dir: "auto" });
  const content = field("Name", label, "MCP clients choose the account by this name.");
  return dialog("Rename account", content, "Save", async () => {
    await api(`/api/accounts/${id}`, "PATCH", { name: label.value });
    render();
  });
}

function remove({ id, name }) {
  const text = "Its credentials are removed, and so are the API keys that only work with this account.";
  return confirmDialog(`Delete ${name}?`, text, "Delete account", async () => {
    await api(`/api/accounts/${id}`, "DELETE");
    toast("Account deleted");
    go("#/accounts");
  });
}

export const accountActions = (account) => [
  button("Test", () => test(account)),
  button("Rename", () => rename(account)),
  button("Delete", () => remove(account), "danger-ghost"),
];
