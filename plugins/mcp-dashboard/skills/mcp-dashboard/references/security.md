# Before it goes public

The template covers these; `npm run check` proves most of them. Check the ones your changes could have touched.

| Rule | Where |
|---|---|
| Credentials and API keys are encrypted at rest; keys are looked up by hash | `core/crypto.ts`, `core/store.ts` |
| Lists show masked keys; the full one is sent only when asked for, never cached | `core/api.ts` |
| An API key never opens the dashboard or its API | `isManager` in `core/auth.ts` |
| A key reaches only its own accounts, and another account's name reads as unknown | `core/run.ts` |
| The session cookie is `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`, and changes need the same origin | `core/auth.ts` |
| Codes are limited per address, per visitor and in total | `startLogin` in `core/store.ts` |
| `ADMIN_TOKEN` never works in a URL | `authenticate` |
| Only the page's own scripts run, and no site can frame it | `public/_headers` |

Check by hand:

- `git log -p` and the staged files hold no secret; `.dev.vars` is ignored.
- Every tool that changes something is `access: "write"`.
- Errors and `console` lines of the service contain no credentials. Services that take a key in the URL are the usual leak.
- A tool that fetches a URL given by the caller refuses other schemes than https, and private addresses.
- `ADMIN_TOKEN` and `ENCRYPTION_KEY` are different random values, and the user keeps a copy of `ENCRYPTION_KEY`: changing it makes saved credentials and keys unreadable.
