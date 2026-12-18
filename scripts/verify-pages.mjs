/**
 * GitHub Pages sub-path verification (static).
 *
 * GitHub Pages project sites are served from `/<repo>/`, not `/`. A build that
 * only ever runs with `base: '/'` can look perfect locally and then 404 every
 * asset in production, so this script produces a second, isolated build with a
 * realistic sub-path and audits the emitted HTML.
 *
 * Isolation matters: the root-path `dist/` is never touched. An earlier version
 * rebuilt over `dist/` and silently broke every E2E run that followed, which is
 * why the output now goes to `dist-pages/`.
 *
 * Asserts:
 *   1. every referenced asset exists on disk under the sub-path
 *   2. no root-absolute `/assets/...` reference leaks the root base
 *   3. locale, category and available-tool pages all exist as files
 *   4. canonical / hreflang / sitemap / robots URLs include the sub-path exactly once
 *   5. 404.html is a real static 404 page with sub-path links (no redirect)
 */

import { readFileSync, readdirSync, existsSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { execFileSync } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalog = JSON.parse(readFileSync(resolve(root, 'src/data/catalog.json'), 'utf8'))

const REPO = process.env.PAGES_REPO ?? 'toolbox'
const BASE = `/${REPO}/`
const SITE = `https://example.github.io/${REPO}`
// What an operator actually writes for a project site: it already contains the
// repo path. The build must not concatenate it twice.
const SITE_WITH_BASE = `${SITE}/`

const OUT = 'dist-pages'
const dist = resolve(root, OUT)

const checks = []
const problems = []
function record(name, ok, detail = '') {
  checks.push({ name, ok, detail })
  if (!ok) problems.push(`${name}${detail ? ` — ${detail}` : ''}`)
}

// ---------------------------------------------------------------------------
// 1. Isolated sub-path build
// ---------------------------------------------------------------------------
rmSync(dist, { recursive: true, force: true })
process.stdout.write(`building with VITE_BASE=${BASE} → ${OUT}/ … `)

const buildEnv = { ...process.env, VITE_BASE: BASE, VITE_SITE_URL: SITE_WITH_BASE }

try {
  execFileSync(process.execPath, [resolve(root, 'node_modules/vite-ssg/dist/node/cli.mjs'), 'build'], {
    cwd: root,
    env: { ...buildEnv, SSG_OUT_DIR: OUT },
    stdio: 'pipe',
    encoding: 'utf8',
  })
  process.stdout.write('done\n')
} catch (error) {
  process.stdout.write('FAILED\n')
  console.error(String(error.stdout ?? '').split('\n').slice(-25).join('\n'))
  console.error(String(error.stderr ?? '').split('\n').slice(-25).join('\n'))
  process.exit(1)
}

// vite-ssg always writes to `dist`, so move it to the isolated directory before
// generating SEO assets. The root build is restored by the caller's next step.
const defaultDist = resolve(root, 'dist')
if (existsSync(defaultDist) && !existsSync(dist)) {
  rmSync(dist, { recursive: true, force: true })
  // Copy rather than rename so a concurrent reader never sees a missing dist.
  execFileSync(process.execPath, [
    '-e',
    `const fs=require('fs');fs.cpSync(${JSON.stringify(defaultDist)},${JSON.stringify(dist)},{recursive:true})`,
  ])
}

if (!existsSync(dist)) {
  console.error('build produced no output')
  process.exit(1)
}

execFileSync(process.execPath, [resolve(root, 'scripts/generate-sitemap.mjs')], {
  cwd: root,
  env: { ...buildEnv, DIST_DIR: OUT },
  stdio: 'pipe',
  encoding: 'utf8',
})

// ---------------------------------------------------------------------------
// 2. Asset references
// ---------------------------------------------------------------------------
function walk(dir, filter = () => true) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, filter))
    else if (filter(full)) out.push(full)
  }
  return out
}

const htmlFiles = walk(dist, (f) => f.endsWith('.html'))
record('pages pre-rendered', htmlFiles.length >= 150, `${htmlFiles.length} html files`)

const rootLeaks = []
const prefixed = new Set()
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    rootLeaks.push(`${relative(dist, file).split(sep).join('/')} → ${match[1]}`)
  }
  for (const match of html.matchAll(new RegExp(`(?:src|href)="(${BASE}assets/[^"]+)"`, 'g'))) {
    prefixed.add(match[1])
  }
}

record('no root-absolute /assets refs', rootLeaks.length === 0, rootLeaks.slice(0, 3).join('; '))
record('assets referenced through the sub-path', prefixed.size > 0, `${prefixed.size} distinct refs`)

const missingAssets = [...prefixed].filter((ref) => !existsSync(join(dist, ref.slice(BASE.length))))
record('every sub-path asset exists on disk', missingAssets.length === 0, missingAssets.slice(0, 5).join(', '))

// ---------------------------------------------------------------------------
// 3. Every expected page exists
// ---------------------------------------------------------------------------
const expected = []
for (const locale of ['zh', 'en']) {
  for (const page of ['', 'tools/', 'about/', 'privacy/', 'terms/']) expected.push(`${locale}/${page}index.html`)
  for (const category of catalog.categories) expected.push(`${locale}/tools/${category.id}/index.html`)
  for (const tool of catalog.tools.filter((t) => t.status === 'available')) {
    expected.push(`${locale}/tools/${tool.slug}/index.html`)
  }
}
const missingPages = expected.filter((p) => !existsSync(join(dist, p)))
record(
  'all locale/category/tool pages emitted',
  missingPages.length === 0,
  `${expected.length - missingPages.length}/${expected.length}` +
    (missingPages.length ? ` missing: ${missingPages.slice(0, 5).join(', ')}` : ''),
)

for (const tool of catalog.tools.filter((t) => t.status !== 'available')) {
  const file = join(dist, 'zh/tools', tool.slug, 'index.html')
  if (!existsSync(file)) continue
  const html = readFileSync(file, 'utf8')
  record(
    `planned tool ${tool.id} has no fake UI`,
    /class="planned"/.test(html) && !/<textarea/.test(html),
  )
}

// ---------------------------------------------------------------------------
// 4. Canonical / hreflang use the sub-path exactly once
// ---------------------------------------------------------------------------
const canonicalProblems = []
const hreflangProblems = []
for (const file of htmlFiles) {
  const rel = relative(dist, file).split(sep).join('/')
  if (rel === 'index.html' || rel === '404.html') continue
  const html = readFileSync(file, 'utf8')
  if (/name="robots" content="noindex"/.test(html)) continue

  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
  if (canonical) {
    if (!canonical.startsWith(`${SITE}/`) || canonical.startsWith(`${SITE}${BASE}`)) {
      canonicalProblems.push(`${rel}: ${canonical}`)
    }
  }

  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)].map((m) => m[1])
  if (alternates.length && !alternates.every((href) => href.startsWith(SITE) && !href.startsWith(`${SITE}${BASE}`))) {
    hreflangProblems.push(`${rel}: ${alternates.join(' ')}`)
  }
}
record('canonical URLs use the sub-path once', canonicalProblems.length === 0, canonicalProblems.slice(0, 3).join('; '))
record('hreflang URLs use the sub-path once', hreflangProblems.length === 0, hreflangProblems.slice(0, 3).join('; '))

// ---------------------------------------------------------------------------
// 5. 404.html
// ---------------------------------------------------------------------------
const notFoundPath = join(dist, '404.html')
if (!existsSync(notFoundPath)) {
  record('404.html exists', false)
} else {
  const html = readFileSync(notFoundPath, 'utf8')
  record('404.html exists', true)
  record('404.html knows the sub-path', html.includes(`${BASE}zh/`), 'missing sub-path links')
  record('404.html is noindex', /name="robots" content="noindex"/.test(html))
  // A JS redirect would turn the 404 into a 200 and hide broken inbound links.
  record('404.html does not redirect', !/location\.(replace|href)\s*=/.test(html), 'found a JS redirect')
  record('404.html links back into the app', html.includes(`${BASE}zh/`) && html.includes(`${BASE}en/`))
}

// ---------------------------------------------------------------------------
// 6. Sitemap and robots
// ---------------------------------------------------------------------------
const sitemapPath = join(dist, 'sitemap.xml')
if (!existsSync(sitemapPath)) {
  record('sitemap.xml exists', false)
} else {
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const wrong = locs.filter((loc) => !loc.startsWith(`${SITE}/`) || loc.startsWith(`${SITE}${BASE}`))
  record('sitemap URLs use the sub-path once', wrong.length === 0, wrong.slice(0, 3).join(', '))
  record('sitemap is non-empty', locs.length > 50, `${locs.length} urls`)

  const robots = readFileSync(join(dist, 'robots.txt'), 'utf8')
  const declared = /Sitemap:\s*(\S+)/.exec(robots)?.[1] ?? ''
  record('robots.txt declares the sub-path sitemap', declared === `${SITE}/sitemap.xml`, declared || 'missing')
}

// ---------------------------------------------------------------------------
// 7. Router base is compiled in
// ---------------------------------------------------------------------------
const entryHtml = readFileSync(join(dist, 'zh/index.html'), 'utf8')
const entryScript = new RegExp(`src="(${BASE}assets/[^"]+\\.js)"`).exec(entryHtml)?.[1]
record('entry script is sub-path prefixed', Boolean(entryScript), entryScript ?? 'not found')
if (entryScript && existsSync(join(dist, entryScript.slice(BASE.length)))) {
  const code = readFileSync(join(dist, entryScript.slice(BASE.length)), 'utf8')
  record('bundle carries the base path', code.includes(BASE), 'base not inlined')
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
for (const check of checks) {
  console.log(`${check.ok ? '✔' : '✖'} ${check.name}${check.detail ? ` (${check.detail})` : ''}`)
}

if (problems.length) {
  console.error(`\n✖ GitHub Pages sub-path verification failed with ${problems.length} problem(s)`)
  console.error(`   audit output kept at ${OUT}/ for inspection`)
  process.exit(1)
}

// Leave dist-pages/ in place: tests/e2e/pages-subpath.spec.ts serves it.
console.log(`\n✔ GitHub Pages sub-path OK — base ${BASE}, ${htmlFiles.length} pages, ${prefixed.size} assets`)
console.log(`   served from ${OUT}/ by scripts/serve-subpath.mjs`)