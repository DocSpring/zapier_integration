#!/bin/sh
# Everything CI checks: CI runs this script, and so do the pre-push hook and `npm run push` (`mise run ci`). There's
# no format check: the pre-commit hook formats with oxfmt.
set -eu
cd "$(dirname "$0")/.."

step() { printf '\n==> %s\n' "$1"; }

step 'Type check'
npx tsc -p .
step 'oxlint'
npx oxlint --deny-warnings
step 'Tests, with a coverage floor'
npx jest --coverage --coverageReporters=text-summary
step "Smoke test: Zapier's validation, the changelog, what a push uploads"
node scripts/smoke_test.js
step 'Dead code and unused dependencies (Knip)'
npx knip
step 'Copy-paste (jscpd)'
npm run duplicates
step 'File lengths'
scripts/check_file_length.sh
step 'Lint suppressions'
scripts/check_lint_suppressions.sh
step 'Spelling (typos)'
typos
step 'Workflows (actionlint, zizmor)'
actionlint
zizmor --offline .github
step 'Secrets (Betterleaks)'
betterleaks git . --config .betterleaks.toml --redact --no-banner
step 'Dependency advisories (npm audit)'
node scripts/check_audit.mjs
step 'Licences'
node scripts/check_licences.mjs
