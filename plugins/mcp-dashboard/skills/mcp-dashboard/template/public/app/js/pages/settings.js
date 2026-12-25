import { api } from "../api.js";
import { render } from "../router.js";
import { ago, badge, button, card, cardHead, h, table, toast } from "../ui.js";

function peopleCard({ emails, emailLogin }) {
  const text =
    "Everyone here sees and changes everything. Change the list with ADMIN_EMAILS in wrangler.jsonc, then deploy.";
  const off =
    "Login by email is off. It needs ADMIN_EMAILS, LOGIN_FROM and the EMAIL binding; " +
    "until then only the admin token works.";
  return card(
    cardHead("Who can log in", text),
    emails.length > 0 &&
      h(
        "ul",
        { className: "plain" },
        emails.map((e) => h("li", {}, e)),
      ),
    !emailLogin && h("p", { className: "muted" }, off),
  );
}

function sessionsCard(sessions) {
  const endOthers = async () => {
    await api("/api/sessions", "DELETE");
    toast("Other browsers are logged out");
    render();
  };
  const others = sessions.length > 1 && button("Log out all others", endOthers);
  const row = (s) => [s.subject ?? "Admin token", ago(s.createdAt), s.current ? badge("This browser", "good") : ""];
  const list = table(["Who", "Since", ""], sessions.map(row), false);
  return card(cardHead("Logged-in browsers", "A login lasts 7 days.", others), list);
}

export async function settings({ meta }) {
  const { sessions } = await api("/api/sessions");
  return { title: "Settings", content: [peopleCard(meta), sessionsCard(sessions)] };
}
