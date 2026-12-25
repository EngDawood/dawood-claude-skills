// The home page's HTML. Everything put into it goes through esc().
import { landing } from "#service";
import { config } from "../config.ts";
import { esc } from "./html.ts";
import { loginButtons } from "./login-buttons.ts";
import { loopBand } from "./loop.ts";
import { connectCard, startSteps, toolList } from "./sections.ts";

export interface HomeState {
  origin: string;
  loggedIn: boolean;
  emailLogin: boolean;
  /** Names of the tools that need no key. */
  publicTools: string[];
}

export const homePage = (state: HomeState) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(config.title)}: ${esc(landing.headline)}</title>
<meta name="description" content="${esc(landing.text)}">
<link rel="icon" href="/app/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app/home.css">
<script src="/app/js/theme.js"></script>
</head>
<body class="landing">
<header>
  <a class="brand" href="/"><img src="/app/icon.svg" alt="" width="28" height="28">${esc(config.title)}</a>
  <a class="btn" href="/app/">${state.loggedIn ? "Open dashboard" : "Log in"}</a>
</header>
<main>
  <section class="hero">
    <div>
      <h1>${esc(landing.headline)}</h1>
      <p class="lead">${esc(landing.text)}</p>
      <div class="row">${loginButtons(state)}</div>
    </div>
    ${connectCard(state)}
  </section>
  ${loopBand()}
  ${landing.showTools ? toolList(state) : ""}
  ${startSteps()}
</main>
</body>
</html>`;
