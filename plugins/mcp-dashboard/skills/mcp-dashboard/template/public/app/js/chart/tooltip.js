import { h } from "../ui/dom.js";
import { count } from "../ui/format.js";

export function tooltip({ x, slot, width }) {
  const element = h("div", { className: "tip", hidden: true });
  const line = (n, label) => h("div", {}, h("b", {}, count(n)), ` ${label}`);
  const hide = () => {
    element.hidden = true;
  };
  const show = (day, i) => {
    const lines = [h("div", { className: "muted" }, day.day), line(day.ok, "successful"), line(day.errors, "failed")];
    element.replaceChildren(...lines);
    element.hidden = false;
    // Beside the day, so that it never covers the bar it describes.
    const right = x(i) + slot + 4;
    const fits = right + element.offsetWidth <= width;
    element.style.left = `${Math.max(0, fits ? right : x(i) - element.offsetWidth - 4)}px`;
  };
  return { element, show, hide };
}
