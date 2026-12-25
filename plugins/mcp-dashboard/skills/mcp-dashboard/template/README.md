# __TITLE__

An MCP server on Cloudflare Workers, with a dashboard for its API keys, accounts and usage.

| Path | What it is |
|---|---|
| `/` | The public home page, with the login buttons. |
| `/app/` | The dashboard. Log in with a code sent by email, or with `ADMIN_TOKEN`. |
| `/mcp` | The MCP server (Streamable HTTP). Send an API key as `Authorization: Bearer <key>`, or as `?token=<key>` for clients that only take a URL. |
| `/v1/tools` | The same tools over plain HTTP: `GET` lists them, `POST /v1/tools/<name>` runs one. |

## Run it

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Open `/app/` and log in with the `ADMIN_TOKEN` from `.dev.vars`. Email codes are not sent locally: Wrangler saves the email and prints the path of the file.

`npm run check` runs the type check, the tests and a build. The tests use no network.

## Deploy it

1. `npx wrangler secret put ADMIN_TOKEN`: at least 24 random characters. `openssl rand -base64 32` makes one.
2. `npx wrangler secret put ENCRYPTION_KEY`: another random value. Keep a copy: without it, saved credentials and API keys cannot be read again.
3. For login by email, `LOGIN_FROM` in `wrangler.jsonc` must be on a domain enabled for [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/). On the free plan, each address in `ADMIN_EMAILS` must be a verified destination address.
4. `npm run deploy`

## Code

- `src/service/`: what this server does, its tools, how its accounts connect, and what the home page says.
- `src/core/`: login, API keys, accounts, usage, storage. The same for every service.
- `public/app/`: the dashboard, plain JavaScript modules without a build step. Everything in it is public. The home page is drawn by `src/core/landing.ts` and styled by `public/app/landing.css`.
- `src/config.ts`: names and the API key prefix.

Everyone in `ADMIN_EMAILS` sees and changes everything; there are no separate users. All data is in one SQLite Durable Object. Credentials and API keys are encrypted in it, and usage is kept for 90 days.
