import { usageChart } from "../../chart/index.js";
import { button, card, cardHead, count, h, table } from "../../ui.js";

const sum = (days, field) => days.reduce((n, d) => n + d[field], 0);
const tile = (label, value) =>
  h("div", {}, h("div", { className: "muted" }, label), h("div", { className: "tile-value" }, value));

function dayTable(days) {
  const used = days.filter((d) => d.ok + d.errors).reverse();
  const rows = used.map((d) => [d.day, count(d.ok), count(d.errors)]);
  return h("div", { hidden: true }, table(["Day", "#Successful", "#Failed"], rows, false));
}

/** Totals and the chart, with the same numbers as a table on request. */
export function dailyCard(days) {
  const ok = sum(days, "ok");
  const errors = sum(days, "errors");
  const list = dayTable(days);
  const toggle = (b) => {
    list.hidden = !list.hidden;
    b.textContent = list.hidden ? "Show as table" : "Hide table";
  };
  const rate = `${Math.floor((ok / (ok + errors)) * 100)}%`;
  const legend = [h("span", { className: "ok" }, "Successful"), h("span", { className: "failed" }, "Failed")];
  return card(
    cardHead("Requests per day", "", button("Show as table", toggle, "small ghost")),
    h(
      "div",
      { className: "tiles" },
      tile("Requests", count(ok + errors)),
      tile("Failed", count(errors)),
      tile("Success rate", rate),
    ),
    h("div", { className: "legend" }, legend),
    usageChart(days),
    list,
  );
}
