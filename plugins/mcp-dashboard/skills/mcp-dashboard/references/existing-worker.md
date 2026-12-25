# Adding the dashboard to an existing worker

1. **Look first.** Find out how the worker checks callers today, where it keeps state, which routes and Durable Objects it has, which clients use it, and whether it is deployed. Done when every existing route is on a list with who may call it.
2. **Scaffold beside it**: run `scaffold.mjs` into a temporary folder with the worker's name. Copy over `src/core/`, `src/app/`, `src/config.ts`, and `test/` without `service.test.ts`. If the worker already has a front end at `/`, serve the dashboard's files under a folder such as `/dashboard/` and update the absolute paths in `index.html`, `ui.js`, `main.js` and `_headers`.
3. **Merge the config.** Add the `assets`, `STORE` and `EMAIL` bindings, the `vars`, and the `#service` import of `package.json`. For Durable Objects, add a **new** migration tag with `new_sqlite_classes: ["Store"]`; tags that were deployed stay exactly as they are.
4. **Turn the existing tools into the service** (see `service.md`): each becomes a `defineTool`, and existing upstream calls stay where they are and are called from `run`.
5. **Merge the routes** of `src/index.ts` with the existing ones. Existing paths keep working.
6. **Keep old clients alive.** If callers use a token today, keep accepting it until the user has moved them to dashboard keys, then remove it. Say plainly which old tokens still work.

Done when `npm run check` passes, every route on the list from step 1 behaves as before, and calls through a dashboard key show up in Usage.
