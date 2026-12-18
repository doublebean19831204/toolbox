// Guards against malformed GitHub Actions workflows. A wrong indent level makes
// the whole workflow silently unusable (GitHub reports "Invalid workflow file"),
// which is invisible in local test runs — this exact defect shipped once.

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = resolve(root, '.github/workflows')

if (!existsSync(dir)) {
  console.log('✔ no workflows directory — nothing to validate')
  process.exit(0)
}

/**
 * Minimal indentation-aware YAML structural check used as a fallback when the
 * `yaml` package is unavailable. A real parse (see below) is always preferred —
 * this structural pass missed a genuinely broken `ci.yml` once, so it must never
 * be the only gate.
 */
function checkYaml(name, text) {
  const problems = []
  const lines = text.split(/\r?\n/)

  let inBlockScalar = false
  let blockIndent = 0

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i]
    const lineNo = i + 1

    if (raw.includes('\t')) problems.push(`${name}:${lineNo}: tab character (YAML requires spaces)`)

    const trimmed = raw.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const indent = raw.length - raw.trimStart().length

    if (inBlockScalar) {
      if (indent > blockIndent) continue
      inBlockScalar = false
    }

    if (/[|>][+-]?\s*$/.test(trimmed)) {
      inBlockScalar = true
      blockIndent = indent
      continue
    }

    if (trimmed.startsWith('- ')) {
      if (indent % 2 !== 0) problems.push(`${name}:${lineNo}: list indent ${indent} is not a multiple of 2`)
    }

    const quotes = (trimmed.match(/(?<!\\)["']/g) ?? []).length
    if (quotes % 2 !== 0) problems.push(`${name}:${lineNo}: unbalanced quote`)
  }

  for (const key of ['name', 'on', 'jobs']) {
    if (!new RegExp(`^${key}:`, 'm').test(text)) problems.push(`${name}: missing top-level key "${key}"`)
  }

  const jobSection = text.split(/^jobs:\s*$/m)[1]
  if (!jobSection || !/^\s+steps:/m.test(jobSection)) {
    problems.push(`${name}: "jobs" must declare at least one job with "steps"`)
  } else if (!/^\s+- (uses|name|run):/m.test(jobSection)) {
    problems.push(`${name}: no steps found under "jobs"`)
  }

  return problems
}

/**
 * Real YAML parse via the `yaml` package that ships as an app dependency. This is
 * what actually catches a mis-indented step: the structural pass above happily
 * accepted a file that `yaml.parse` rejects with
 * "mapping values are not allowed here".
 */
async function parseYamlStrict(name, text) {
  let YAML
  try {
    YAML = (await import('yaml')).default
  } catch {
    return null // dependency unavailable — fall back to the structural check
  }
  try {
    const doc = YAML.parse(text)
    if (!doc || typeof doc !== 'object') return [`${name}: document is not a mapping`]
    for (const key of ['name', 'on', 'jobs']) {
      if (!(key in doc)) return [`${name}: missing top-level key "${key}"`]
    }
    const jobs = doc.jobs ?? {}
    const invalid = Object.entries(jobs).filter(
      ([, job]) => !job || typeof job !== 'object' || !Array.isArray(job.steps) || job.steps.length === 0,
    )
    return invalid.map(([id]) => `${name}: job "${id}" has no steps`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const line = /line (\d+)/.exec(message)?.[1]
    return [`${name}:${line ?? '?'}: invalid YAML — ${message.split('\n')[0]}`]
  }
}

const problems = []
const files = readdirSync(dir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))

if (!files.length) {
  console.log('✔ no workflow files found')
  process.exit(0)
}

let parsedStrictly = 0
for (const file of files) {
  const text = readFileSync(join(dir, file), 'utf8')
  const strict = await parseYamlStrict(file, text)
  if (strict === null) {
    problems.push(...checkYaml(file, text))
  } else {
    parsedStrictly += 1
    problems.push(...strict)
  }
}

if (problems.length) {
  console.error(`\n✖ ${problems.length} workflow problem(s):`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

console.log(`✔ ${files.length} workflow file(s) valid (${parsedStrictly} parsed strictly): ${files.join(', ')}`)