// The pages, in the order of the menu: the first part of the URL's hash, label, and how to draw it.
import { accounts } from "./pages/accounts/index.js";
import { connect } from "./pages/connect/page.js";
import { keys } from "./pages/keys/page.js";
import { settings } from "./pages/settings.js";
import { tools } from "./pages/tools.js";
import { usage } from "./pages/usage/page.js";

const PAGES = [
  { path: "accounts", label: "Accounts", draw: accounts },
  { path: "keys", label: "API keys", draw: keys },
  { path: "tools", label: "Tools", draw: tools },
  { path: "usage", label: "Usage", draw: usage },
  { path: "connect", label: "Connect", draw: connect },
  { path: "settings", label: "Settings", draw: settings },
];

export const pagesFor = (meta) => PAGES.filter((p) => p.path !== "accounts" || meta.connector);
