import { alertBox, h } from "../../ui.js";
import { emailStep, tokenStep } from "./steps.js";

/** The login page. `done` runs once logged in. */
export function login(session, done) {
  const box = h("div");
  const flow = { session, done, show: (...elements) => box.replaceChildren(...elements) };
  const wantsToken = new URLSearchParams(location.search).get("login") === "token"; // from the home page
  // Started once the page is in the document, so that its field can take the focus.
  queueMicrotask(() => (session.emailLogin && !wantsToken ? emailStep(flow) : tokenStep(flow)));
  const logo = h("img", { src: "icon.svg", alt: "", width: 40, height: 40 });
  const problems = session.problems.length > 0 && alertBox("This worker is not fully set up", session.problems);
  return h("div", { className: "login" }, h("div", { className: "login-card" }, logo, problems, box));
}
