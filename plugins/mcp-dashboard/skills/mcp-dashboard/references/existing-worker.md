# Adding the dashboard to an existing worker

1. **Look first.** Find out how the worker checks callers today, where it keeps state, which routes and Durable Objects it has, which clients use it, and whether it is deployed. Done when every existing route is on a list with who may call it.
2. **Scaffold beside it**: run `scaffold.mjs` into a temporary folder with the worker's name. Copy over `src/core/`, `src/config.ts`, `public/`, and `test/` without `service.test.ts`. If the worker already serves static files, put `public/app/` into its assets folder instead and add the `/app/*` rule to its `_headers`. The dashboard stays at `/app/`; an existing home page at `/` stays as it is: leave out `landingPage`, and add a "Log in" link to `/app/` if the user wants one.
3. **Merge the config.** Add the `assets`, `STORE` and `EMAIL` bindings, the `vars`, and the `#service` import of `package.json`. For Durable Objects, add a **new** migration tag with `new_sqlite_classes: ["Store"]`; tags that were deployed stay exactly as they are.
4. **Turn the existing tools into the service** (see `service.md`): each becomes a `defineTool`, and existing upstream calls stay where they are and are called from `run`.
5. **Merge the routes** of `src/index.ts` with the existing ones. Existing paths keep working.
6. **Keep old clients alive.** If callers use a token today, keep accepting it until the user has moved them to dashboard keys, then remove it. Say plainly which old tokens still work.

Done when `npm run check` passes, every route on the list from step 1 behaves as before, and calls through a dashboard key show up in Usage.
