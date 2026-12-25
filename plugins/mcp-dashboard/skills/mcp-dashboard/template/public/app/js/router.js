// Draws the page that the URL's hash names: #/<page>/<id>?<query>
// Pages import only `go` and `render` from here; main.js hands over the rest,
// so that this file does not depend on the pages.
import { pageError, pageView } from "./page-view.js";

let app = null; // { meta, main, nav, pages }
let drawing = 0;

export function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function readHash(pages) {
  const [path, search] = location.hash.slice(2).split("?");
  const [wanted, id] = path.split("/");
  const page = pages.find((p) => p.path === wanted) ?? pages[0];
  return { page, id, query: Object.fromEntries(new URLSearchParams(search)) };
}

function markCurrent(nav, page) {
  for (const a of nav.querySelectorAll("a")) {
    if (a.dataset.page === page.path) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

/** Draws the current page. Pages call it again after a change. */
export async function render() {
  if (!app) return;
  const { meta, main, nav, pages } = app;
  const turn = ++drawing;
  const { page, id, query } = readHash(pages);
  markCurrent(nav, page);
  const view = await page.draw({ id, meta, query }).then(pageView, (e) => pageError(e, render));
  if (turn !== drawing) return; // a newer page took over
  document.title = view.title ? `${view.title} · ${meta.title}` : meta.title;
  main.replaceChildren(...view.elements);
}

export function startRouter(parts) {
  app = parts;
  return render();
}

export function stopRouter() {
  app = null;
  drawing++;
}

addEventListener("hashchange", () => {
  scrollTo(0, 0);
  render();
});
