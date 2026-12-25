---
name: mcp-dashboard
description: Dashboard for an MCP server or Cloudflare Worker, with email-code login, API keys, connected accounts and usage. This skill should be used when creating a new MCP server or worker that needs a web app to manage it, when adding a dashboard, login, API keys or usage tracking to an existing worker, or when changing a project made from this template.
---

# MCP dashboard

A tested **template** supplies the whole dashboard. The work is the **service**: the tools of this server and, if it has accounts, how they connect.

| Folder | In a new project |
|---|---|
| `src/service/` | Yours to write, including the words on the home page. Ships with an example to replace. |
| `src/routes/` | One file per URL. Changes only for a new URL. |
| `src/core/`, `src/store/`, `src/home/` | Login, keys, accounts, usage, encryption, the home page's HTML. Leave as is; the tests run them against a stand-in service. |
| `public/app/` | The dashboard, served at `/app/`. It draws forms, tools and limits from what the service declares, so it needs changes only for a new page. |

Every file has **at most 50 lines of code**, one route or one tool each. Read [references/code-rules.md](references/code-rules.md) before writing code: it also says how to split, and what deserves a test.

To add this to a worker that already exists, follow [references/existing-worker.md](references/existing-worker.md) instead of step 2.

## 1. Settle the choices

Read them from the request and the repository, and ask only for what is missing, in one message:

- **Name** of the worker, and the name people see.
- **Accounts**: does the server act as somebody's account at a service (X, GitHub, a shop)? One or many of them connect through the dashboard. A server that needs no login, or has one fixed key of its own, has none.
- **Public tools**: should some tools work without an API key? Only tools that change nothing and use no account can. The user opens them on the Tools page after the deploy; the default is that every tool needs a key.
- **Who logs in**: the email addresses. Everyone on the list sees and changes everything; if each user must see only their own data, say that the template does not do this and stop for a decision.
- **Sender address** of the login codes. See [references/email-login.md](references/email-login.md) for what it needs and for receiving codes in agentic-inbox.

Done when all five are known, or email login is knowingly left for later.

## 2. Create the project

```bash
node <this skill's folder>/scripts/scaffold.mjs --name my-mcp --dir ./my-mcp --accounts yes --emails me@example.com --from login@example.com
```

`--help` lists every option. Then in the project: `npm install`, `cp .dev.vars.example .dev.vars`, `npm run check`.

Done when `npm run check` passes before anything was changed.

## 3. Write the service

Write `src/service/` following [references/service.md](references/service.md), and replace `test/service.test.ts` with tests of it. Look up the service's real API documentation first: endpoints, how credentials are sent, what a rejected credential looks like.

Done when no example code is left (`grep -rn EXAMPLE src test` finds nothing), the tests cover what [code-rules.md](references/code-rules.md) names, and `npm run check` passes.

## 4. Look at it

Run `npm run dev`, open `/`, log in with the `ADMIN_TOKEN` of `.dev.vars`, and go through it in a real browser (Playwright, if there is no other): connect an account, create a key, call a tool with that key, open Usage. Take screenshots of the home page (logged out and in) and of every dashboard page at 1280 px and 390 px wide, light and dark, and look at each one. To change the look or add a page, read [references/design.md](references/design.md) first.

Done when the browser console is free of errors, nothing scrolls sideways at 390 px, the call shows up in Usage, and a call without a key is refused except for tools made public. Show the user the screenshots.

## 5. Deploy

Deploying is public and needs the user's yes. Go through [references/security.md](references/security.md), then tell the user what will be created, and ask. After the yes, follow "Deploy it" in the project's README. Secrets go in with `wrangler secret put`, typed by the user or generated straight into it, and stay out of the chat, the repository and the logs.

Done when, on the live URL, a login code arrived and worked, a client called one tool with a dashboard key, and `/api/keys` and `/mcp` answer 401 without a login or key (`/mcp` only while no tool is public).
