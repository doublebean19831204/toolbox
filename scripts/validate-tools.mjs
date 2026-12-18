// Registry validation — catches duplicated IDs, missing metadata and unregistered components.
// Runs as `npm run validate`, and in CI before the build.
// (Comments must be // — this file is executed by Node, not parsed as Markdown.)

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalog = JSON.parse(readFileSync(resolve(root, 'src/data/catalog.json'), 'utf8'))
const toolsSource = readFileSync(resolve(root, 'src/data/tools.ts'), 'utf8')

const errors = []
const warnings = []

const VALID_STATUS = new Set(['available', 'planned', 'disabled'])
const VALID_PRIVACY = new Set(['local', 'external-api'])

// Every tool must be registered in the explicit loader map.
function loaderTarget(id) {
  const pattern = new RegExp(`'${id}':\\s*\\(\\)\\s*=>\\s*import\\('([^']+)'\\)`)
  return pattern.exec(toolsSource)?.[1]
}

const ids = new Set()
const slugs = new Set()
const categoryIds = new Set(catalog.categories.map((category) => category.id))

if (catalog.categories.length !== 8) errors.push(`expected 8 categories, found ${catalog.categories.length}`)
if (catalog.tools.length !== 60) errors.push(`expected 60 tools, found ${catalog.tools.length}`)

for (const category of catalog.categories) {
  for (const locale of ['zh', 'en']) {
    if (!category.name?.[locale]) errors.push(`category ${category.id}: missing name.${locale}`)
    if (!category.description?.[locale]) errors.push(`category ${category.id}: missing description.${locale}`)
  }
}

for (const tool of catalog.tools) {
  const label = tool.id ?? '(no id)'
  if (!tool.id) errors.push('tool without id')
  if (ids.has(tool.id)) errors.push(`${label}: duplicate id`)
  ids.add(tool.id)

  if (!tool.slug) errors.push(`${label}: missing slug`)
  if (slugs.has(tool.slug)) errors.push(`${label}: duplicate slug "${tool.slug}"`)
  slugs.add(tool.slug)

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(tool.slug ?? '')) errors.push(`${label}: slug "${tool.slug}" is not kebab-case`)
  if (!categoryIds.has(tool.category)) errors.push(`${label}: unknown category "${tool.category}"`)
  if (!VALID_STATUS.has(tool.status)) errors.push(`${label}: invalid status "${tool.status}"`)
  if (!VALID_PRIVACY.has(tool.privacy?.mode)) errors.push(`${label}: invalid privacy mode "${tool.privacy?.mode}"`)
  if (!tool.icon) errors.push(`${label}: missing icon`)

  for (const locale of ['zh', 'en']) {
    if (!tool.name?.[locale]) errors.push(`${label}: missing name.${locale}`)
    if (!tool.description?.[locale]) errors.push(`${label}: missing description.${locale}`)
    if (!tool.privacy?.description?.[locale]) errors.push(`${label}: missing privacy.description.${locale}`)
    if (!tool.seo?.title?.[locale]) errors.push(`${label}: missing seo.title.${locale}`)
    if (!tool.seo?.description?.[locale]) errors.push(`${label}: missing seo.description.${locale}`)
  }

  if (!Array.isArray(tool.keywords) || tool.keywords.length === 0) errors.push(`${label}: no keywords`)

  // SEO must be unique; duplicate titles waste crawl budget.
  for (const locale of ['zh', 'en']) {
    const title = tool.seo?.title?.[locale]
    if (!title) continue
    const clash = catalog.tools.filter((other) => other.id !== tool.id && other.seo?.title?.[locale] === title)
    if (clash.length) errors.push(`${label}: seo.title.${locale} duplicates ${clash.map((item) => item.id).join(', ')}`)
  }

  if (tool.status === 'available') {
    const target = loaderTarget(tool.id)
    if (!target) {
      errors.push(`${label}: status is available but no loader is registered in src/data/tools.ts`)
      continue
    }
    const file = resolve(root, target.replace('@/', 'src/'))
    if (!existsSync(file)) errors.push(`${label}: loader points to missing file ${target}`)
  } else if (loaderTarget(tool.id)) {
    warnings.push(`${label}: has a loader but status is "${tool.status}"`)
  }
}

// Report tools registered in the loader map that the catalog doesn't know about.
for (const match of toolsSource.matchAll(/'([A-Z]+-\d{3})':\s*\(\)\s*=>/g)) {
  if (!ids.has(match[1])) errors.push(`loader registered for unknown tool id ${match[1]}`)
}

for (const warning of warnings) console.warn(`warn: ${warning}`)

if (errors.length) {
  console.error(`\n✖ ${errors.length} problem(s):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

const available = catalog.tools.filter((tool) => tool.status === 'available').length
console.log(`✔ catalog valid — ${catalog.tools.length} tools (${available} available), ${catalog.categories.length} categories`)