import { h } from "../../ui.js";
import { errorForm } from "../../ui/error-form.js";

/** One screen of the login: a single field, a button, and another way in. */
export function showStep({ show }, { title, text, control, label, submit, other }) {
  const send = h("button", { className: "btn primary wide", type: "submit" }, label);
  const { form, error } = errorForm(send, submit);
  form.append(control, error, send);
  show(h("h1", {}, title), h("p", { className: "muted" }, text), form, other || "");
  control.querySelector("input").focus();
}
