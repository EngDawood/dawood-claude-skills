import { svg } from "../ui/dom.js";
import { count } from "../ui/format.js";
import { HEIGHT, LEFT } from "./scale.js";

export function gridLines({ width, step, ceiling, y }) {
  const lines = [];
  for (let n = 0; n <= ceiling; n += step) {
    lines.push(
      svg("line", { class: "grid", x1: LEFT, x2: width, y1: y(n), y2: y(n) }),
      svg("text", { x: LEFT - 8, y: y(n) + 4, "text-anchor": "end" }, count(n)),
    );
  }
  return lines;
}

/** Every day of a week; otherwise only the first and the last. */
export function dayLabels(days, { x, slot, width }) {
  const label = (day, at, anchor) => svg("text", { x: at, y: HEIGHT - 4, "text-anchor": anchor }, day.day.slice(5)); // month and day
  if (days.length <= 7) return days.map((d, i) => label(d, x(i) + slot / 2, "middle"));
  return [label(days[0], LEFT, "start"), label(days.at(-1), width, "end")];
}
