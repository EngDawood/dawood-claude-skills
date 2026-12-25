# Code rules

`npm run size` checks the first rule, and `npm run check` runs it.

- **At most 50 lines of code per file**, in `src/`, `public/`, `scripts/` and `test/`. Blank lines and comments are free; a line has at most 140 characters, and a stylesheet has one rule per line.
- **One route, one file, in a folder that follows the URL.** `POST /auth/verify` is `src/routes/auth/verify.ts`. Small reads and deletes of one thing may share a file. Each folder's `index.ts` is only the table of its routes. The dashboard does the same: `#/accounts` is `public/app/js/pages/accounts/`.
- **A route reads the request, calls something, and answers.** What two routes need goes to `src/core/`; what touches the database goes to `src/store/`.
- **One tool, one file** in `src/service/tools/`, listed in its `index.ts`.

## When a file gets too long

Split by **responsibility**: name what each part does, and give each its own file under that name. When the only names that come to mind are `helpers2` or `part-b`, the cut is in the wrong place; look for repeated code to share or steps to simplify first.

- Move along the seams that exist: a type, a list of constants, a function others could use, one card of a page, one topic of the storage.
- Imports go one way: routes > core > store. When two files need each other, the shared part belongs in a third.
- Lines joined to pass the check make the code worse than it was. So does an exception for one file in `check-size.mjs`.

## Tests

Test what would hurt if it broke unnoticed: who gets in, what a key can reach, writes at the service, credentials the service rejects, and parsing that has already gone wrong once. A tool that passes its arguments on and returns a few fields needs none; try it once instead.

## Splitting the files of an existing worker

Do this only when the user asked for it; otherwise the rules apply to new files, and existing ones stay as they are.

1. List the files over 50 lines with what each is responsible for, and show the user the plan before moving anything.
2. Make sure the behaviour can be checked: run the tests, or write down requests and their answers for the routes concerned.
3. Move one part at a time, lowest risk first: types and constants, then pure functions, then routes, then storage. Moving changes no behaviour, names or answers; improvements are a separate commit.
4. Run the check and commit after every move, so that a mistake costs one step.
