import { h } from "./dom.js";
import { toast } from "./toast.js";

export function field(label, control, help) {
  control.id ||= `f-${crypto.randomUUID()}`;
  const hint = help && h("p", { className: "muted small" }, help);
  return h("div", { className: "field" }, h("label", { htmlFor: control.id }, label), control, hint);
}

export const input = (props = {}) => h("input", { type: "text", autocomplete: "off", spellcheck: false, ...props });

/** `options` are [value, label] pairs. */
export function select(options, value, props = {}) {
  const el = h(
    "select",
    props,
    options.map(([v, label]) => h("option", { value: v }, label)),
  );
  el.value = value ?? options[0]?.[0];
  return el;
}

/** A switch that goes back when `save` fails. */
export function switchBox(checked, label, save) {
  const box = h("input", { type: "checkbox", role: "switch", checked, "aria-label": label });
  box.addEventListener("change", async () => {
    try {
      await save(box.checked);
    } catch (e) {
      box.checked = !box.checked;
      toast(e.message, "err");
    }
  });
  return h("label", { className: "switch", title: label }, box, h("span", { className: "track" }));
}
