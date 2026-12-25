import { api } from "../../api.js";
import { card, cardHead, count, h } from "../../ui.js";

function meter({ label, used, limit, resetsAt }) {
  const numbers = h("span", { className: "muted" }, `${count(used)} of ${count(limit)}`);
  const bar = { min: 0, max: limit, value: used, high: limit * 0.8, optimum: 0, "aria-label": label };
  const reset = resetsAt && h("p", { className: "muted small" }, `Resets ${new Date(resetsAt).toLocaleString()}`);
  return h("div", {}, h("div", { className: "row between" }, label, numbers), h("meter", bar), reset);
}

/** Loads on its own, because the service may be slow. */
export function quotaCard({ id }) {
  const say = (text) => h("p", { className: "muted" }, text);
  const body = h("div", { className: "quota" }, say("Loading…"));
  api(`/api/accounts/${id}/quota`)
    .then(({ quota }) => body.replaceChildren(...quota.map(meter)))
    .catch((e) => body.replaceChildren(say(e.message)));
  const text = "What this account has used, as the service reports it, including use outside this worker.";
  return card(cardHead("Limits at the service", text), body);
}
