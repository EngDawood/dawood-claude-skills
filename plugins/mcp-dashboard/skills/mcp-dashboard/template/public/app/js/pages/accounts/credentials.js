// The dialogs that take an account's credentials.
import { api } from "../../api.js";
import { go, render } from "../../router.js";
import { dialog, field, h, input, toast } from "../../ui.js";

function credentialFields({ fields, help }) {
  const inputs = fields.map((f) => input({ className: "mono", placeholder: f.placeholder, required: !f.optional }));
  const label = (f) => (f.optional ? `${f.label} (optional)` : f.label);
  return {
    content: [h("p", { className: "muted" }, help), fields.map((f, i) => field(label(f), inputs[i], f.help))],
    read: () => Object.fromEntries(fields.map((f, i) => [f.name, inputs[i].value])),
  };
}

function report(account, success) {
  if (account.status === "ok") toast(success);
  else toast(`Saved, but it could not be tested: ${account.lastError}`, "err");
}

export function connectAccount({ connector }) {
  const form = credentialFields(connector);
  const label = input({ maxLength: 60, dir: "auto" });
  const help = "How you and your MCP clients call it. By default its own name.";
  const content = [form.content, field("Name (optional)", label, help)];
  return dialog(`Connect ${connector.noun}`, content, "Connect", async () => {
    const { account } = await api("/api/accounts", "POST", { name: label.value, credentials: form.read() });
    report(account, `${account.name} is connected`);
    go(`#/accounts/${account.id}`);
  });
}

export function replaceCredentials({ id, name }, { connector }) {
  const form = credentialFields(connector);
  return dialog(`New credentials for ${name}`, form.content, "Save", async () => {
    const { account } = await api(`/api/accounts/${id}`, "PATCH", { credentials: form.read() });
    report(account, "New credentials saved and working");
    render();
  });
}
