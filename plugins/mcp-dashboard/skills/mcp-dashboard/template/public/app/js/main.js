// Shows the login page or the dashboard.
import { api, onLoggedOut } from "./api.js";
import { login } from "./pages/login/page.js";
import { startRouter, stopRouter } from "./router.js";
import { shell } from "./shell.js";
import { h, toast } from "./ui.js";

const app = document.getElementById("app");
let inside = false;

async function start() {
  inside = false;
  stopRouter();
  const session = await api("/auth/session");
  if (!session.loggedIn) return app.replaceChildren(login(session, start));
  const meta = await api("/api/meta");
  inside = true;
  const { element, main, nav, pages } = shell(meta, start);
  app.replaceChildren(element);
  await startRouter({ meta, main, nav, pages });
}

const boot = () =>
  start().catch((e) => {
    app.replaceChildren(h("p", { className: "boot" }, `Could not reach the server: ${e.message}`));
  });

onLoggedOut(() => {
  if (!inside) return;
  toast("You were logged out", "err");
  boot();
});
boot();
