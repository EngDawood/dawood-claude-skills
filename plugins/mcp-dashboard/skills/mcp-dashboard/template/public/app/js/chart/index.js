// Requests per day, stacked: successful below, failed on top.
import { h, svg } from "../ui/dom.js";
import { dayLabels, gridLines } from "./axes.js";
import { dayColumn } from "./day.js";
import { HEIGHT, makeScale } from "./scale.js";
import { tooltip } from "./tooltip.js";

function draw(box, days, width) {
  const scale = makeScale(days, width);
  const tip = tooltip(scale);
  const columns = days.map((day, i) => dayColumn(day, i, scale, tip));
  const attrs = { width, height: HEIGHT, role: "group", "aria-label": "Requests per day" };
  box.replaceChildren(svg("svg", attrs, ...gridLines(scale), ...columns, ...dayLabels(days, scale)), tip.element);
}

export function usageChart(days) {
  const box = h("div", { className: "chart" });
  let width = 0;
  // Drawn at its real size, so text stays readable on a phone.
  new ResizeObserver(([entry]) => {
    const next = Math.floor(entry.contentRect.width);
    if (next && next !== width) draw(box, days, (width = next));
  }).observe(box);
  return box;
}
