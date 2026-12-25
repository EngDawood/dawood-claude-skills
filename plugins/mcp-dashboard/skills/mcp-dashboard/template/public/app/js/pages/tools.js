import { api } from "../api.js";
import { badge, card, cardHead, h, switchBox, table, toast } from "../ui.js";

const describe = (t) =>
  h(
    "div",
    {},
    ...[h("span", { className: "strong" }, t.title), " ", h("code", { className: "muted" }, t.name)],
    h("p", { className: "muted" }, t.description),
  );

function publicSwitch(tool, publicAccess) {
  if (!tool.canBePublic || !publicAccess) return h("span", { className: "muted nowrap" }, "Needs a key");
  return switchBox(tool.public, `Make ${tool.title} public`, async (open) => {
    await api(`/api/tools/${tool.name}`, "PATCH", { public: open });
    toast(open ? `Anyone can now use ${tool.title}` : `${tool.title} needs an API key again`);
  });
}

export async function tools() {
  const { tools: all, publicAccess } = await api("/api/tools");
  const row = (t) => [describe(t), badge(t.access === "read" ? "Read" : "Write"), publicSwitch(t, publicAccess)];
  const text =
    "Anyone with the address can use a public tool, without an API key. " +
    "Tools that change something or use an account always need a key.";
  return {
    title: "Tools",
    text: "What a client can do with this server.",
    content: [card(cardHead("Public access", text), table(["Tool", "Access", "Public"], all.map(row)))],
  };
}
