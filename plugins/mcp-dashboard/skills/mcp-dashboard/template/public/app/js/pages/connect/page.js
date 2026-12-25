import { api } from "../../api.js";
import { card, cardHead, codeBlock, empty, h, link, select } from "../../ui.js";
import { CLIENTS, WITHOUT_KEY } from "./snippets.js";

const step = ({ title, text }, code) => h("div", {}, h("h3", {}, title), h("p", { className: "muted" }, text), code);
const isUsable = (k) => k.enabled && !(k.expiresAt && new Date(k.expiresAt) < new Date());

/** The steps for one of the keys. Shown with the masked key; Copy puts the real one in. */
function withKey(keys, meta) {
  const steps = h("div", { className: "stack" });
  const choice = select(
    keys.map((k) => [k.id, k.name]),
    keys[0].id,
    { "aria-label": "API key" },
  );
  const draw = () => {
    const key = keys.find((k) => k.id === choice.value);
    const real = (make) => api(`/api/keys/${key.id}/token`).then((r) => make(meta, r.token));
    steps.replaceChildren(
      ...CLIENTS.map((c) =>
        step(
          c,
          codeBlock(c.make(meta, key.token), () => real(c.make)),
        ),
      ),
    );
  };
  choice.addEventListener("change", draw);
  draw();
  return card(cardHead("Set up a client", "Copy fills in the real key.", choice), steps);
}

function withoutKey(open, meta) {
  const names = open.map((t) => t.title).join(", ");
  const steps = WITHOUT_KEY.map((c) => step(c, codeBlock(c.make(meta))));
  return card(
    cardHead("Without a key", `Anyone can use the public tools: ${names}.`),
    h("div", { className: "stack" }, steps),
  );
}

export async function connect({ meta }) {
  const [{ keys }, { tools }] = await Promise.all([api("/api/keys"), api("/api/tools")]);
  const usable = keys.filter(isUsable);
  const open = tools.filter((t) => t.public);
  const none = () => empty("No usable API key", "Create one first.", link("Go to API keys", "#/keys", "btn primary"));
  return {
    title: "Connect",
    text: "Use this server from an MCP client or your own code.",
    content: [usable.length ? withKey(usable, meta) : card(none()), open.length > 0 && withoutKey(open, meta)],
  };
}
