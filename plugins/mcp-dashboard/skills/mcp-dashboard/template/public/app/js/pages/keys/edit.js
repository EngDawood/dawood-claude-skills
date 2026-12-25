import { api } from "../../api.js";
import { render } from "../../router.js";
import { dialog, field, h, input, select, toast } from "../../ui.js";
import { accountsField } from "./accounts-field.js";
import { expiryField } from "./expiry-field.js";
import { dangerZone, showToken } from "./token.js";

const ACCESS = [
  ["write", "Read and write"],
  ["read", "Read only"],
];

/** Creates a key, or edits `key`. `chosen` are the accounts ticked at first. */
export function editKey(key, accounts, meta, chosen = key?.accountIds) {
  if (meta.connector && !accounts.length) return toast("Connect an account first", "err");
  const example = "e.g. Claude on my phone";
  const label = input({ value: key?.name ?? "", required: true, maxLength: 60, placeholder: example, dir: "auto" });
  const access = select(ACCESS, key?.access);
  const expiry = expiryField(key);
  const reach = meta.connector ? accountsField(accounts, chosen) : null;

  const content = [
    field("Name", label),
    reach?.elements,
    h(
      "div",
      { className: "cols" },
      field("Access", access, "Read-only keys cannot see or run tools that change something."),
      expiry.element,
    ),
    key && dangerZone(key, meta),
  ];
  return dialog(key ? `Edit ${key.name}` : "New API key", content, key ? "Save" : "Create key", async () => {
    const settings = { name: label.value, access: access.value, ...expiry.read(), ...reach?.read() };
    if (key) {
      await api(`/api/keys/${key.id}`, "PATCH", settings);
      toast("Saved");
    } else {
      showToken("API key created", (await api("/api/keys", "POST", settings)).token, meta);
    }
    render();
  });
}
