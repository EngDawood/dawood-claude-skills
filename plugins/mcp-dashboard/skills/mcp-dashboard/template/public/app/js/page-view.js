// Turns what a page returns into elements.
import { alertBox, button, h, icon, name } from "./ui.js";

/** `back` is [href, label]; empty entries of `actions` and `content` are skipped. */
export function pageView({ title, text, actions = [], back, content }) {
  const head = h(
    "div",
    {},
    back && h("a", { className: "back", href: back[0] }, icon("back"), back[1]),
    h("h1", {}, name(title)),
    text && h("p", { className: "muted" }, text),
  );
  const buttons = h("div", { className: "row" }, actions);
  return { title, elements: [h("div", { className: "page-head" }, head, buttons), ...content.filter(Boolean)] };
}

export const pageError = (error, retry) => ({
  elements: [alertBox("This page could not be loaded", error.message, button("Try again", retry))],
});
