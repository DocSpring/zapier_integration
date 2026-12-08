'use strict'

// Loads the integration as Zapier does (index.js through zapier-platform-core) and checks what a push would upload:
// - Zapier's own validation of the definition, as `zapier-platform validate` runs it;
// - CHANGELOG.md has an entry for package.json's version, which index.js gives Zapier;
// - files that hold secrets stay out of source.zip, which `zapier-platform push` builds from what git doesn't ignore.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const zapier = require('zapier-platform-core')
const App = require(path.join(root, 'index.js'))
const pkg = require(path.join(root, 'package.json'))

async function main() {
  const problems = []

  const { results } = await zapier.createAppHandler(App)(
    { command: 'validate', calledFromCli: true },
    {},
  )
  for (const error of results) {
    problems.push(`Zapier's validation: ${error.property} ${error.message}`)
  }

  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
  if (!changelog.split('\n').includes(`## ${pkg.version}`)) {
    problems.push(`CHANGELOG.md has no "## ${pkg.version}" entry`)
  }

  for (const file of ['.env', '.environment']) {
    try {
      execFileSync('git', ['check-ignore', '-q', file], { cwd: root })
    } catch {
      problems.push(`git doesn't ignore ${file}, so zapier-platform push would upload it`)
    }
  }

  const count = ['creates', 'searches', 'triggers'].map(
    (kind) => `${Object.keys(App[kind]).length} ${kind}`,
  )
  if (problems.length > 0) {
    console.error(`Smoke test:\n${problems.map((p) => `  ${p}`).join('\n')}`)
    process.exit(1)
  }
  console.log(`Smoke test: version ${pkg.version} is valid (${count.join(', ')})`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
