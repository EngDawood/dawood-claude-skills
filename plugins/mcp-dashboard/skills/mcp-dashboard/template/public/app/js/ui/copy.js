import { button } from "./blocks.js";
import { toast } from "./toast.js";

/** `text` may be a promise. Pass it on without awaiting it: Safari only copies right after a click. */
export async function copy(text) {
  const value = Promise.resolve(text);
  const blob = value.then((t) => new Blob([t], { type: "text/plain" }));
  try {
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
  } catch (e) {
    await value; // when the text itself failed to load, say that instead
    throw e;
  }
  toast("Copied");
}

/** `load` gives the text, or a promise of it, when clicked. */
export const copyButton = (load, kind = "small") => button("Copy", () => copy(load()), kind);
