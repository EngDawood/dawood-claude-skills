// The menu and the space for the pages.
import { api } from "./api.js";
import { pagesFor } from "./pages.js";
import { h, icon, toast } from "./ui.js";

function toggleTheme() {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.dataset.theme = (root.dataset.theme || system) === "dark" ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
}

/** On a phone the menu is closed until its button is pressed. */
function menuButton(side) {
  const attrs = { type: "button", "aria-label": "Menu", "aria-controls": side.id };
  const menu = h("button", { className: "icon-btn", ...attrs }, icon("menu"));
  const show = (open) => {
    side.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", () => show(!side.classList.contains("open")));
  show(false);
  return { menu, close: () => show(false) };
}

export function shell(meta, loggedOut) {
  const logout = async () => {
    await api("/auth/logout", "POST").catch((e) => toast(e.message, "err"));
    loggedOut();
  };
  const side = h("aside", { className: "sidebar", id: "sidebar" });
  const { menu, close } = menuButton(side);
  const entry = ({ path, label }) => h("a", { href: `#/${path}`, "data-page": path }, icon(path), label);
  const pages = pagesFor(meta);
  const nav = h("nav", { "aria-label": "Pages", onclick: close }, pages.map(entry));
  const logo = h("img", { src: "icon.svg", alt: "", width: 24, height: 24 });
  const foot = [
    h("button", { type: "button", onclick: toggleTheme }, icon("theme"), "Light / dark"),
    h("button", { type: "button", onclick: logout }, icon("logout"), "Log out"),
  ];
  side.append(h("div", { className: "brand" }, logo, meta.title), nav, h("div", { className: "sidebar-foot" }, foot));
  const main = h("main");
  const element = h("div", { className: "shell" }, h("div", { className: "topbar" }, menu, meta.title), side, main);
  return { element, main, nav, pages };
}
