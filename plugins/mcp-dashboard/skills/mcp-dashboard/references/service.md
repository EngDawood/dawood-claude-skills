# Writing the service

`src/service/index.ts` exports four things, with their types in `connector.ts`, `tool.ts` and `landing.ts` of `src/core/`: `connector`, `tools`, `instructions`, `landing`. The shipped example (GitHub, or DNS for a project without accounts) shows each part in use.

## Connector

How one account connects. `null` for a service without accounts: the Accounts page, the `account` argument and `accounts_list` then disappear.

- `fields` draws the form. Ask for the fewest values that work, and write `help` as the clicks that lead to them. All of them are stored encrypted.
- `normalize` turns what people really paste (a whole cookie header, a URL, extra quotes) into clean values.
- `check` makes the cheapest call that proves who the account is. Three answers, and the difference matters:
  - `ok` with `identity`: the service's **permanent** id, never a user name that can change. It stops the same account being connected twice, and stops new credentials from silently pointing existing keys at someone else.
  - `failed`: the service refused the credentials. They are not saved.
  - `unknown`: a timeout, an outage, a rate limit. They can be saved, untested.
- `rejected` gets every error a tool throws. Return a text only when the credentials themselves are the problem: the account is then marked "Needs new credentials". A 403 or 429 is usually about the one request, not the account.
- `quota` is optional; leave it out if the service does not report limits. The dashboard already counts requests.

Credentials that expire and rotate (OAuth refresh tokens): refresh inside the call and store the result with `context.saveCredentials`.

## Tools

One `defineTool`, in a file of its own, per action a user would name. Use `callService` for requests: it adds a timeout and throws the `UpstreamError` that `rejected` reads.

- `access`: `"write"` for everything that changes something at the service, even if it can be undone. A read-only key is only as safe as this label.
- `account: false` for a tool that needs no account, such as a lookup of public data. It gets no `account` argument and no credentials. Together with `access: "read"`, this lets the owner make the tool **public**: usable without an API key, through a switch on the Tools page. In a service without accounts every read tool can be made public, including one that uses the owner's own fixed key, so say in the hand-over which tools cost money or quota.
- `destructive: true` when it cannot be undone; clients then ask first.
- `description` is what the model chooses by: what it does, what comes back, when to use another tool. Say who sees the result of a write.
- Return the few fields a model needs instead of the raw answer, and offer `limit` or a cursor for lists.
- Throw `HttpError` for wrong arguments: the message goes to the model, and it is not counted as usage.

`accounts_list` exists already, and `account` is added to the arguments of every tool that uses one; the credentials that arrive in `run` are those of the chosen account.

## Home page

`landing` is what the public page at `/` says. Write the headline as what people get, in the words they would use, and the text as what the server does and for whom. Promise only what the tools do. The page adds the login buttons that are set up, the tools and the first steps by itself.

`landing.loop` is the band that passes by without end under the headline. Fill it with five or more real things that show at a glance what the server is about: the sites or sources it reads, the kinds of things it can look up, or, failing that, the clients it works with. Give every item its logo or none (`logo`, a file in `public/app/logos/`; logos of one colour that reads on light and dark work best). Name customers or partners only when the user confirms they are.

It is public: for a private server set `showTools: false` and keep the text free of details that should stay private.

## Tests

`startWorker({ build: "real" })` runs the bundled worker with your service. `state.upstream` answers its outgoing requests, so nothing reaches the network. Test the writes and a credential the service rejects; [code-rules.md](code-rules.md) says what else is worth it.

New variables and bindings go in `src/env.ts` and `wrangler.jsonc`, and into `DEFAULTS` in `test/harness/worker.ts`.
