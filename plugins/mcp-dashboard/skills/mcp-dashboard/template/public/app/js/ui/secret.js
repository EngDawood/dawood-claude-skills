import { button } from "./blocks.js";
import { copyButton } from "./copy.js";
import { h } from "./dom.js";

/** A masked value with Show and Copy; the real one is only fetched when asked for. */
export function secret(label, masked, load) {
  const value = h("code", {}, masked);
  const toggle = async (b) => {
    const hide = b.textContent === "Hide";
    value.textContent = hide ? masked : (await load()) || "(not set)";
    b.textContent = hide ? "Show" : "Hide";
  };
  const show = button("Show", toggle, "small ghost");
  const copy = copyButton(() => load().then((t) => t || ""), "small ghost");
  return h(
    "div",
    { className: "secret" },
    label && h("span", { className: "muted" }, label),
    value,
    h("div", { className: "row" }, show, copy),
  );
}

/** Shows `shown`; Copy takes `load`, which may fetch the real text. */
export const codeBlock = (shown, load = () => shown) =>
  h("div", { className: "code" }, h("pre", {}, shown), copyButton(load));
