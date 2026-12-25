// The shell around the pages, and which page the URL's hash names: #/<page>/<id>?<query>
import { api, onLoggedOut } from "./api.js";
import { h, icon, toast } from "./ui.js";
import { accounts } from "./views/accounts.js";
import { connect } from "./views/connect.js";
import { keys } from "./views/keys.js";
import { login } from "./views/login.js";
import { settings } from "./views/settings.js";
import { usage } from "./views/usage.js";

const PAGES = { accounts: ["Accounts", accounts], keys: ["API keys", keys], usage: ["Usage", usage], connect: ["Connect", connect], settings: ["Settings", settings] };
const app = document.getElementById("app");
let meta, main, nav, drawing = 0;

export const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

/** Draws the page named by the URL. Pages call it again after a change. */
export async function render() {
  if (!meta) return;
  const turn = ++drawing;
  const [path, search] = location.hash.slice(2).split("?");
  const [wanted, id] = path.split("/");
  const pages = Object.keys(PAGES).filter((p) => p !== "accounts" || meta.connector);
  const page = pages.includes(wanted) ? wanted : pages[0];
  for (const a of nav.querySelectorAll("a")) {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  try {
    const { title, text, actions = [], back, content } = await PAGES[page][1]({ id, meta, query: Object.fromEntries(new URLSearchParams(search)) });
    if (turn !== drawing) return; // a newer page took over
    document.title = `${title} · ${meta.title}`;
    main.replaceChildren(
      h("div", { className: "page-head" },
        h("div", {}, back && h("a", { className: "back", href: back[0] }, icon("back"), back[1]), h("h1", {}, h("bdi", {}, title)), text && h("p", { className: "muted" }, text)),
        h("div", { className: "row" }, ...actions.filter(Boolean))),
      ...content.filter(Boolean));
  } catch (e) {
    if (turn === drawing && meta) main.replaceChildren(h("div", { className: "alert" }, h("div", {}, h("strong", {}, "This page could not be loaded"), h("p", {}, e.message)), h("button", { className: "btn", onclick: render }, "Try again")));
  }
}

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  localStorage.setItem("theme", (root.dataset.theme = dark ? "light" : "dark"));
}

function shell() {
  const pages = Object.entries(PAGES).filter(([p]) => p !== "accounts" || meta.connector);
  const side = h("aside", { className: "sidebar", id: "sidebar" });
  const menu = h("button", { className: "icon-btn menu", type: "button", "aria-label": "Menu", "aria-expanded": "false", "aria-controls": "sidebar",
    onclick: () => menu.setAttribute("aria-expanded", String(side.classList.toggle("open"))) }, icon("menu"));
  nav = h("nav", { "aria-label": "Pages", onclick: () => { side.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } },
    pages.map(([p, [label]]) => h("a", { href: `#/${p}`, "data-page": p }, icon(p), label)));
  side.append(h("div", { className: "brand" }, h("img", { src: "/icon.svg", alt: "", width: 24, height: 24 }), meta.title), nav,
    h("div", { className: "sidebar-foot" },
      h("button", { type: "button", onclick: toggleTheme }, icon("theme"), "Light / dark"),
      h("button", { type: "button", onclick: async () => { await api("/auth/logout", "POST").catch((e) => toast(e.message, "err")); start(); } }, icon("logout"), "Log out")));
  main = h("main", {});
  app.replaceChildren(h("div", { className: "shell" }, h("div", { className: "topbar" }, menu, meta.title), side, main));
}

export async function start() {
  meta = undefined;
  drawing++;
  const session = await api("/auth/session");
  if (!session.loggedIn) return app.replaceChildren(login(session, start));
  meta = await api("/api/meta");
  shell();
  await render();
}

const boot = () => start().catch((e) => app.replaceChildren(h("p", { className: "boot" }, `Could not reach the server: ${e.message}`)));
onLoggedOut(() => { if (meta) { toast("You were logged out", "err"); boot(); } });
addEventListener("hashchange", () => { scrollTo(0, 0); render(); });
boot();
