import { h } from "./dom.js";
import { toast } from "./toast.js";

/** A button that is disabled while `run` works, and shows its error. */
export function button(label, run, kind = "") {
  const el = h("button", { className: `btn ${kind}`, type: "button" }, label);
  el.addEventListener("click", async () => {
    el.disabled = true;
    await Promise.resolve()
      .then(() => run(el))
      .catch((e) => toast(e.message, "err"));
    el.disabled = false;
  });
  return el;
}

export const link = (label, href, className = "") => h("a", { href, className }, label);
export const badge = (label, kind = "") => h("span", { className: `badge ${kind}` }, label);
/** Text typed by people: may be written right to left. */
export const name = (text, className = "") => h("bdi", { className }, text);

export const card = (...children) => h("section", { className: "card" }, ...children);

export const cardHead = (title, text, ...actions) =>
  h(
    "div",
    { className: "card-head" },
    h("div", {}, h("h2", {}, title), text && h("p", { className: "muted" }, text)),
    actions.some(Boolean) && h("div", { className: "row" }, ...actions),
  );

export const empty = (title, text, action) =>
  h("div", { className: "empty" }, h("strong", {}, title), text && h("p", {}, text), action);

/** Something is wrong. `detail` is text or a list. */
export function alertBox(title, detail, action) {
  const text = Array.isArray(detail)
    ? h(
        "ul",
        {},
        detail.map((d) => h("li", {}, d)),
      )
    : h("p", {}, detail);
  return h("div", { className: "alert" }, h("div", {}, h("strong", {}, title), text), action);
}
