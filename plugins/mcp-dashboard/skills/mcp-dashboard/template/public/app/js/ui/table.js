import { h } from "./dom.js";

/**
 * Cells of a column whose head starts with "#" are numbers. `rows` are arrays of
 * cells. On a phone each row becomes a block, unless `stacked` is false.
 */
export function table(heads, rows, stacked = true) {
  const columns = heads.map((t) => ({ label: t.replace(/^#/, ""), className: t.startsWith("#") ? "num" : "" }));
  const head = ({ label, className }) =>
    h("th", { className, scope: "col" }, label || h("span", { className: "sr" }, "Actions"));
  const cell = (content, i) => h("td", { className: columns[i].className, "data-label": columns[i].label }, content);
  const el = h(
    "table",
    { className: stacked ? "stacks" : "" },
    h("thead", {}, h("tr", {}, columns.map(head))),
    h(
      "tbody",
      {},
      rows.map((row) => h("tr", {}, row.map(cell))),
    ),
  );
  return h("div", { className: "table-wrap" }, el);
}
