import { svg } from "../ui/dom.js";
import { PLOT, TOP } from "./scale.js";

const GAP = 2; // between successful and failed

/** Rounded at the top end only, square where it meets the bar below or the axis. */
function block(className, x, bar, from, to, round) {
  const r = round ? Math.max(0, Math.min(4, bar / 2, from - to)) : 0;
  const top = `q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}`;
  return svg("path", { class: className, d: `M${x} ${from}V${to + r}${top}V${from}z` });
}

/** The bar of one day, and the area around it that shows the tooltip. */
export function dayColumn(day, i, { x, y, slot, bar }, tip) {
  const total = day.ok + day.errors;
  const left = x(i) + (slot - bar) / 2;
  const column = svg("g", { class: "day" });
  if (day.ok) column.append(block("ok", left, bar, y(0), y(day.ok), !day.errors));
  if (day.errors) {
    const from = y(day.ok) - (day.ok ? GAP : 0);
    column.append(block("failed", left, bar, from, Math.min(y(total), from - 1), true));
  }
  const area = { x: x(i), y: TOP, width: slot, height: PLOT, tabindex: total ? 0 : -1 };
  const label = `${day.day}: ${total} requests, ${day.errors} failed`;
  column.append(svg("rect", { class: "hit", role: "img", "aria-label": label, ...area }));
  for (const event of ["pointerenter", "focusin"]) column.addEventListener(event, () => tip.show(day, i));
  for (const event of ["pointerleave", "focusout"]) column.addEventListener(event, tip.hide);
  return column;
}
