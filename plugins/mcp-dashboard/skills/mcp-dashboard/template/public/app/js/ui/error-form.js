import { h } from "./dom.js";

/** A form that disables `send` while it submits, and shows what went wrong in `error`. */
export function errorForm(send, submit) {
  const error = h("p", { className: "form-error", role: "alert", hidden: true });
  const form = h("form");
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (send) send.disabled = true;
    error.hidden = true;
    try {
      await submit();
    } catch (e) {
      error.textContent = e.message;
      error.hidden = false;
    }
    if (send) send.disabled = false;
  });
  return { form, error };
}
