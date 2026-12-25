import { badge, field, h, name, select } from "../../ui.js";

/** Tick boxes for the accounts of a key, and which of them is the default. */
export function accountsField(accounts, chosen = accounts.length === 1 ? [accounts[0].id] : []) {
  const first = select([["", ""]], "");
  const firstField = field("Default account", first, "Used when a request names no account.");
  const boxes = accounts.map((a) => h("input", { type: "checkbox", value: a.id, checked: chosen.includes(a.id) }));
  const ticked = () => accounts.filter((_, i) => boxes[i].checked);

  const update = () => {
    const before = first.value || chosen[0];
    const options = ticked();
    first.replaceChildren(...options.map((a) => h("option", { value: a.id }, a.name)));
    first.value = options.some((a) => a.id === before) ? before : (options[0]?.id ?? "");
    firstField.hidden = options.length < 2;
  };
  update();

  const line = (a, i) => h("label", { className: "check" }, boxes[i], name(a.name), !a.enabled && badge("Disabled"));
  const list = h("fieldset", { onchange: update }, h("legend", {}, "Accounts"), accounts.map(line));
  return {
    elements: [list, firstField],
    read: () => {
      const others = ticked()
        .map((a) => a.id)
        .filter((id) => id !== first.value);
      return { accountIds: first.value ? [first.value, ...others] : [] };
    },
  };
}
