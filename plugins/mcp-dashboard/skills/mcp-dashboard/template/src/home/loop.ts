import { landing } from "#service";
import type { LoopItem } from "../core/landing.ts";
import { esc } from "./html.ts";

const MIN_ITEMS = 12; // fewer would leave holes on a wide screen

const draw = ({ name, logo }: LoopItem) =>
  logo ? `<li><img src="${esc(logo)}" alt="${esc(name)}" height="28"></li>` : `<li><bdi>${esc(name)}</bdi></li>`;

const list = (items: LoopItem[], className = "") =>
  `<ul${className && ` class="${className}" aria-hidden="true"`}>${items.map(draw).join("")}</ul>`;

/**
 * A band of names or logos that passes by without end: two equal halves, moved by
 * one half. The checkbox covers it, so that a tap pauses it without any script.
 */
export function loopBand(): string {
  const { label, items } = landing.loop;
  if (!items.length) return "";
  const copies = Math.ceil(MIN_ITEMS / items.length);
  const filler = Array.from({ length: copies - 1 }, () => items).flat();
  // Screen readers get each item once; the repeats are only there for the eye.
  const half = list(items) + (filler.length ? list(filler, "copy") : "");
  const again = list([...items, ...filler], "copy");
  return `<div class="loop">
    <p class="muted">${esc(label)}</p>
    <div class="loop-window">
      <input type="checkbox" aria-label="Pause the moving list">
      <div class="loop-track"><div>${half}</div><div>${again}</div></div>
    </div>
  </div>`;
}
