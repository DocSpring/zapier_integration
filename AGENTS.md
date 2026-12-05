# DocSpring's Zapier integration

The integration's design and naming rules are in `DESIGN.md`; read it before changing an action, search or trigger.

## Checks

`mise run ci` (`scripts/ci.sh`) runs what CI runs, and the pre-push hook runs it too. Set up a checkout with
`mise install`, `npm ci` and `lefthook install`. CI (`.github/workflows/ci.yml`) runs on pull requests and on main.
A new version reaches Zapier only through `npm run push`, which runs the same checks first and stops if one fails
(it needs the Zapier CLI, `zapier-platform`, installed and signed in).

| Check                          | Tool                                                                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Type check                     | `tsc` on the JavaScript (`checkJs`, `tsconfig.json`), with Zapier's and Jest's types                                                                                                                                           |
| Lint                           | oxlint, warnings fail                                                                                                                                                                                                          |
| Tests, with a coverage floor   | Jest (`jest.config.js`): statements 96%, branches 85%, functions 98%, lines 97%. Raise the floor as coverage rises; never lower it                                                                                             |
| Smoke test                     | `scripts/smoke_test.js`: Zapier's own validation of the app (what `zapier-platform validate` runs), a `CHANGELOG.md` entry for `package.json`'s version, and `.env` ignored by git, so `zapier-platform push` never uploads it |
| Dead code, unused dependencies | Knip (`knip.json`)                                                                                                                                                                                                             |
| Copy-paste                     | jscpd (`.jscpd.json`): any clone of 8 lines or more fails. A false positive (the same `require` lines in two files) gets `// jscpd:ignore-start` and `// jscpd:ignore-end` with a comment saying what it repeats               |
| File length                    | `scripts/check_file_length.sh`: 500 lines for code, 1000 for tests. Split the file                                                                                                                                             |
| Lint suppressions              | `scripts/check_lint_suppressions.sh`: no `eslint-disable`, `oxlint-disable` or `@ts-` comments                                                                                                                                 |
| Spelling                       | typos (`_typos.toml`)                                                                                                                                                                                                          |
| Workflows                      | actionlint, zizmor (`.github/zizmor.yml`). Actions are pinned to commit SHAs: `pinact run`                                                                                                                                     |
| Secrets                        | Betterleaks over the whole history (`.betterleaks.toml` allows the tests' fixture password only)                                                                                                                               |
| Dependency advisories          | `scripts/check_audit.mjs`: `npm audit`, minus `audit-ignores.json`. Each ignore has a reason and an expiry at most six months away, and the check fails once an ignore expires or no longer matches an advisory                |
| Licences                       | `scripts/check_licences.mjs`: the runtime dependencies, which go into the bundle Zapier runs, must be permissive. Zapier's own SDK and three of its dependencies are named exceptions, each with its reason                    |

There's no format check. The pre-commit hook (`lefthook.yml`) formats staged files with oxfmt (`.oxfmtrc.json`), fixes
spelling and what oxlint can fix, and stages the result. `npm run format` formats everything.

`zapier-platform-cli` isn't a dev dependency: it brings several hundred packages, many with advisories, into the
audit. The smoke test runs the validation it would run through `zapier-platform-core`.

Tool versions are pinned in `mise.toml` and `package.json`, each at least 7 days old when pinned. Dependabot
(`.github/dependabot.yml`) waits 7 days before it proposes a new version.
