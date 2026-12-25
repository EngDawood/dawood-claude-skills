# Login by email

The worker sends an 8-digit code through the `EMAIL` binding (Cloudflare Email Sending). It works once, for 10 minutes, in the browser that asked. `ADMIN_TOKEN` is the second way in, for when email is down.

## What it needs

1. `LOGIN_FROM` on a domain enabled for Email Sending in the Cloudflare account that runs the worker.
2. `ADMIN_EMAILS`, comma separated.
3. Recipients the account may send to. On Workers Free that is only verified destination addresses (dashboard > Email > Destination addresses); Workers Paid can send to any address.

Limits and prices change: check https://developers.cloudflare.com/email-service/ before telling the user what is free. If one of the three is missing, leave `ADMIN_EMAILS` empty; the login page then asks for the token.

A wrong address gets the same answer as a right one, on purpose. So when no code arrives, look in `npx wrangler tail` for `login email not sent: …`.

## Receiving codes in agentic-inbox

An address on a domain that agentic-inbox receives works like any other: put it in `ADMIN_EMAILS`. Two things to check:

- agentic-inbox must not depend on this worker for its own login, or losing one locks both.
- By default it hands every new email to its AI drafter and to Telegram. A login code is a password for ten minutes, so check that the installed version leaves login codes out of the drafter, and ask the user whether they want codes in Telegram. Both can be switched off per mailbox.

## Another way to log in

- **Another mail provider** (Resend, for example): change only `src/core/login-email.ts`, and `emailLoginReady` in `src/core/admin.ts`, and keep the key as a secret.
- **Cloudflare Access in front**: protect `/app/*`, `/api/*` and `/auth/*` only. MCP clients cannot pass its login page, so `/mcp` and `/v1/*` stay outside it, guarded by their API keys.
