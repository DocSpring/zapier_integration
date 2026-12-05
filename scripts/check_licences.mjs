// The integration's runtime dependencies, which go into the bundle Zapier runs, must be under a permissive licence.
// Dev dependencies aren't in the bundle and aren't checked.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ALLOWED = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'Unlicense',
])

// Packages whose package.json doesn't name an allowed licence, each with the reason it's fine.
const EXCEPTIONS = {
  'zapier-platform-core':
    "Zapier's own SDK, under the Zapier Platform Agreement: the integration only runs on Zapier.",
  'zapier-platform-schema': 'Part of the same SDK, under the same agreement.',
  'urlsafe-base64':
    "MIT, as its readme says (its package.json names no licence); a dependency of Zapier's SDK.",
  'json-metaschema': "Public domain; a dependency of Zapier's SDK.",
}

// Whether an SPDX expression lets us use the package under allowed licences only: OR needs one side allowed, AND
// both, AND binds tighter than OR, and parentheses group. `WITH` (a licence exception) is never allowed.
function allowed(licence) {
  if (!licence) return false
  const tokens = licence.match(/\(|\)|[^\s()]+/g) ?? []
  let i = 0
  const orExpression = () => {
    let result = andExpression()
    while (tokens[i] === 'OR') {
      i += 1
      result = andExpression() || result
    }
    return result
  }
  const andExpression = () => {
    let result = term()
    while (tokens[i] === 'AND') {
      i += 1
      result = term() && result
    }
    return result
  }
  const term = () => {
    const token = tokens[i++]
    if (token === '(') {
      const result = orExpression()
      if (tokens[i++] !== ')') throw new Error('unbalanced')
      return result
    }
    if (token === undefined) throw new Error('incomplete')
    if (tokens[i] === 'WITH') {
      i += 2
      return false
    }
    return ALLOWED.has(token)
  }
  // Text that isn't an SPDX expression ("SEE LICENSE IN LICENSE") isn't allowed: it needs a named exception.
  try {
    const result = orExpression()
    return i === tokens.length && result
  } catch {
    return false
  }
}

const tree = JSON.parse(
  execFileSync('npm', ['ls', '--omit=dev', '--all', '--json', '--long'], {
    encoding: 'utf8',
  }),
)
const problems = []
const used = new Set()
let count = 0
function walk(deps) {
  for (const [name, dep] of Object.entries(deps ?? {})) {
    if (!dep.path) continue
    count += 1
    const manifest = JSON.parse(fs.readFileSync(path.join(dep.path, 'package.json'), 'utf8'))
    const licence = typeof manifest.license === 'string' ? manifest.license : manifest.license?.type
    if (!allowed(licence)) {
      if (EXCEPTIONS[name]) used.add(name)
      else problems.push(`${name}@${dep.version}: ${licence ?? 'no licence'}`)
    }
    walk(dep.dependencies)
  }
}
walk(tree.dependencies)

for (const name of Object.keys(EXCEPTIONS)) {
  if (!used.has(name)) problems.push(`${name}: the exception no longer applies. Remove it.`)
}
if (problems.length > 0) {
  console.error(`Runtime dependency licences:\n${problems.map((p) => `  ${p}`).join('\n')}`)
  process.exit(1)
}
console.log(`Licences: ${count} runtime dependencies, all allowed (${used.size} named exceptions)`)
