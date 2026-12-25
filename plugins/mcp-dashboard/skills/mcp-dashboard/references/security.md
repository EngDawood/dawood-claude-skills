# Before it goes public

The template covers these; `npm run check` proves most of them. Check the ones your changes could have touched.

| Rule | Where |
|---|---|
| Credentials and API keys are encrypted at rest; keys are looked up by hash | `core/vault.ts`, `store/key-tokens.ts` |
| Lists show masked keys; the full one is sent only when asked for, never cached | `routes/keys/`, `json` in `core/router.ts` |
| An API key never opens the dashboard or its API | `isManager` in `core/session.ts`, checked for all of `/api/` in `index.ts` |
| A key reaches only its own accounts, and another account's name reads as unknown | `core/choose-account.ts` |
| The session cookie is `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`, and changes need the same origin | `core/session.ts` |
| Codes are limited per address, per visitor and in total | `store/logins.ts` |
| `ADMIN_TOKEN` never works in a URL | `core/caller.ts` |
| Without a key only the tools switched to public run; they are read-only, get no account and no credentials, and each visitor has a limit | `core/public-access.ts`, `core/tool-rules.ts` |
| Only the page's own scripts run, and no site can frame it | `public/_headers` |

Check by hand:

- `git log -p` and the staged files hold no secret; `.dev.vars` is ignored.
- Every tool that changes something is `access: "write"`.
- Each public tool, one by one: it costs nothing much when strangers call it all day, shows nothing private, and uses no paid key of the owner. The limit (`PUBLIC_LIMIT` in `wrangler.jsonc`, 30 calls a minute per address) is approximate and counted per Cloudflare location: it stops a flood from one visitor, and is no budget.
- Errors and `console` lines of the service contain no credentials. Services that take a key in the URL are the usual leak.
- A tool that fetches a URL given by the caller refuses other schemes than https, and private addresses.
- `ADMIN_TOKEN` and `ENCRYPTION_KEY` are different random values, and the user keeps a copy of `ENCRYPTION_KEY`: changing it makes saved credentials and keys unreadable.
