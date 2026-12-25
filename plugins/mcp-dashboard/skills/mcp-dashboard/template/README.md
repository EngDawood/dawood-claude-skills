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

`npm run check` runs the size check, the type check, the tests and a build. The tests use no network.

## Deploy it

1. `npx wrangler secret put ADMIN_TOKEN`: at least 24 random characters. `openssl rand -base64 32` makes one.
2. `npx wrangler secret put ENCRYPTION_KEY`: another random value. Keep a copy: without it, saved credentials and API keys cannot be read again.
3. For login by email, `LOGIN_FROM` in `wrangler.jsonc` must be on a domain enabled for [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/). On the free plan, each address in `ADMIN_EMAILS` must be a verified destination address.
4. `npm run deploy`

## Code

- `src/service/`: what this server does, its tools, how its accounts connect, and what the home page says.
- `src/routes/`: one file per URL, in folders that follow the URLs. `index.ts` lists them all.
- `src/core/`: what the routes share: who is calling, running a tool, encryption.
- `src/store/`: the database, one file per topic.
- `src/home/`: the HTML of the home page.
- `public/app/`: the dashboard, plain JavaScript modules without a build step. Everything in it is public.
- `src/config.ts`: names and the API key prefix.

Every file has at most 50 lines of code, comments not counted; `npm run size` checks it. Split by what the parts do, one responsibility per file.

## Public tools

A tool that changes nothing and uses no account can be opened to everyone with a switch on the dashboard's Tools page. It then needs no API key, on `/mcp` and on `/v1/tools`. Each visitor may make about 30 such calls a minute (`PUBLIC_LIMIT` in `wrangler.jsonc`). Usage counts them as "Public, without a key".

## Good to know

Everyone in `ADMIN_EMAILS` sees and changes everything; there are no separate users. All data is in one SQLite Durable Object. Credentials and API keys are encrypted in it, and usage is kept for 90 days.
