import type { HomeState } from "./page.ts";

const button = (label: string, href: string, primary: boolean) =>
  `<a class="btn${primary ? " primary" : ""}" href="${href}">${label}</a>`;

/** Only the logins that are set up. */
export function loginButtons({ loggedIn, emailLogin }: HomeState): string {
  if (loggedIn) return button("Open dashboard", "/app/", true);
  const byToken = button("Log in with admin token", "/app/?login=token", !emailLogin);
  return emailLogin ? button("Log in with email", "/app/", true) + byToken : byToken;
}
