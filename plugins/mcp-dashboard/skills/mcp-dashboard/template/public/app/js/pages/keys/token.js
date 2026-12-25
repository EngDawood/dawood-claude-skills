// The key itself: shown after it was made, replaced, or deleted.
import { api } from "../../api.js";
import { render } from "../../router.js";
import { button, codeBlock, confirmDialog, dialog, field, h, input, toast } from "../../ui.js";
import { mcpConfig } from "../connect/snippets.js";

export const showToken = (title, token, meta) =>
  dialog(title, [
    field("API key", input({ value: token, readOnly: true, className: "mono" })),
    h("p", { className: "strong" }, "Config for MCP clients"),
    codeBlock(mcpConfig(meta, token)),
    h("p", { className: "muted small" }, "The Connect page has the steps for each client."),
  ]);

function regenerate(key, meta) {
  const text = "The current key stops working at once. Every app that uses it needs the new one.";
  return confirmDialog(`Regenerate ${key.name}?`, text, "Regenerate", async () => {
    const { token } = await api(`/api/keys/${key.id}/regenerate`, "POST");
    showToken("New API key", token, meta);
    render();
  });
}

const remove = (key) =>
  confirmDialog(`Delete ${key.name}?`, "Apps that use this key stop working at once.", "Delete key", async () => {
    await api(`/api/keys/${key.id}`, "DELETE");
    toast("Key deleted");
    render();
  });

/** Regenerate and Delete; each closes the dialog it is in and opens its own. */
export function dangerZone(key, meta) {
  const instead = (open) => (b) => {
    b.closest("dialog").close();
    return open(key, meta);
  };
  return h(
    "div",
    { className: "row danger-zone" },
    button("Regenerate", instead(regenerate)),
    button("Delete key", instead(remove), "danger-ghost"),
  );
}
