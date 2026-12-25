import { h } from "./dom.js";
import { errorForm } from "./error-form.js";
import { icon } from "./icons.js";

/**
 * A dialog around `content`. `submit` returns false to stay open; an error is
 * shown inside it. Resolves when it closes.
 */
export function dialog(title, content, submitLabel, submit, kind = "primary") {
  const el = h("dialog", { "aria-label": title });
  const close = () => el.close();
  const ok = submitLabel && h("button", { className: `btn ${kind}`, type: "submit" }, submitLabel);
  const cancel = h("button", { className: "btn", type: "button", onclick: close }, submit ? "Cancel" : "Done");
  const x = h(
    "button",
    { className: "icon-btn", type: "button", "aria-label": "Close", onclick: close },
    icon("close"),
  );
  const { form, error } = errorForm(ok, async () => {
    if (!submit || (await submit()) !== false) close();
  });
  form.append(
    h("header", {}, h("h2", {}, title), x),
    h("div", { className: "dialog-body" }, content, error),
    h("footer", {}, cancel, ok),
  );
  el.append(form);
  document.body.append(el);
  el.showModal();
  el.querySelector("[autofocus], .dialog-body input, .dialog-body select")?.focus();
  return new Promise((resolve) => {
    el.addEventListener("close", () => {
      el.remove();
      resolve();
    });
  });
}

export const confirmDialog = (title, text, label, run) => dialog(title, h("p", {}, text), label, run, "danger");
