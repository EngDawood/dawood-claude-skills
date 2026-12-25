import { h } from "./dom.js";

/** A short message at the bottom; `kind` "err" for a failure. */
export function toast(text, kind = "ok") {
  const el = h("div", { className: `toast ${kind}` }, text);
  const box = document.getElementById("toasts");
  box.append(el);
  // Shown again each time, to be above a dialog that opened since.
  box.hidePopover();
  box.showPopover();
  setTimeout(() => el.remove(), kind === "err" ? 8000 : 4000);
}
