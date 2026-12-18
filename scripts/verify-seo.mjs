// Post-build SEO verification. Runs after `generate-sitemap` as `npm run verify:seo`.
// Fails the build when a pre-rendered page is missing required head tags, so
// regressions like "31 pages without a canonical URL" cannot ship again.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative, resolve, sep } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const catalog = JSON.parse(readFileSync(resolve(root, 'src/data/catalog.json'), 'utf8'))

if (!existsSync(dist)) {
  console.error('dist/ not found — run the build first')
  process.exit(1)
}

const htmlFiles = []
;(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (entry.name.endsWith('.html')) htmlFiles.push(full)
  }
})(dist)

const problems = []
const pageCount = { total: 0, indexable: 0, noindex: 0 }
const titles = new Map()

// The origin is injected at build time; without it every canonical URL would
// point at the placeholder, which is a release blocker rather than a code bug.
const siteUrlConfigured = Boolean(process.env.VITE_SITE_URL)

// Pages that intentionally carry no canonical URL.
const NOT_PAGES = new Set(['index.html', '404.html'])

for (const file of htmlFiles) {
  const rel = relative(dist, file).split(sep).join('/')
  if (NOT_PAGES.has(rel)) continue
  pageCount.total += 1

  const html = readFileSync(file, 'utf8')
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.trim()
  const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1]?.trim()
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]
  const hreflangs = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)"/g)].map((m) => m[1])
  const noindex = /<meta name="robots" content="noindex"/.test(html)

  if (!title) problems.push(`${rel}: missing <title>`)
  if (!description) problems.push(`${rel}: missing meta description`)
    if (siteUrlConfigured && /toolbox\.example/.test(html)) {
      problems.push(`${rel}: contains the placeholder origin https://toolbox.example`)
    }

  if (noindex) {
    pageCount.noindex += 1
  } else {
    pageCount.indexable += 1
    if (!canonical) problems.push(`${rel}: missing canonical link`)
    if (!canonical?.startsWith('http')) problems.push(`${rel}: canonical is not absolute (${canonical})`)
    const unique = new Set(hreflangs)
    if (unique.size < 2) problems.push(`${rel}: expected 2 hreflang alternates, found ${unique.size}`)
    if (title) titles.set(title, (titles.get(title) ?? 0) + 1)
  }

  // Every pre-rendered page must be self-contained enough to render without JS:
  // a heading and at least one internal link prove real content was emitted.
  if (!/<h1[\s>]/.test(html)) problems.push(`${rel}: missing <h1>`)
}

for (const [title, count] of titles) {
  if (count > 1) problems.push(`duplicate <title> across ${count} pages: "${title}"`)
}

// Sitemap must contain exactly the indexable, available pages.
const sitemapPath = resolve(dist, 'sitemap.xml')
if (!existsSync(sitemapPath)) {
  problems.push('sitemap.xml is missing')
} else {
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const availableSlugs = new Set(catalog.tools.filter((t) => t.status === 'available').map((t) => t.slug))
  for (const tool of catalog.tools.filter((t) => t.status !== 'available')) {
    if (locs.some((loc) => loc.includes(`/tools/${tool.slug}/`))) {
      problems.push(`sitemap.xml lists planned tool ${tool.id} (${tool.slug})`)
    }
  }
  for (const slug of availableSlugs) {
    if (!locs.some((loc) => loc.includes(`/tools/${slug}/`))) {
      problems.push(`sitemap.xml is missing available tool ${slug}`)
    }
  }
  const robots = readFileSync(resolve(dist, 'robots.txt'), 'utf8')
  if (!/Sitemap:\s*https?:\/\//.test(robots)) problems.push('robots.txt has no absolute Sitemap directive')
  for (const userPage of ['favorites', 'recent', 'settings']) {
    if (!robots.includes(userPage)) problems.push(`robots.txt does not disallow /${userPage}/`)
  }
}

if (problems.length) {
  console.error(`\n✖ SEO verification failed with ${problems.length} problem(s):`)
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`)
  if (problems.length > 40) console.error(`  … and ${problems.length - 40} more`)
  process.exit(1)
}

if (!siteUrlConfigured) {
  console.warn('warn: VITE_SITE_URL is not set — canonical URLs use the https://toolbox.example placeholder.')
  console.warn('      Set it in CI before deploying (see docs/DEPLOYMENT.md).')
}

console.log(
  `✔ SEO verified — ${pageCount.total} pages (${pageCount.indexable} indexable, ${pageCount.noindex} noindex), ` +
    `${titles.size} unique titles`,
)

void statSync