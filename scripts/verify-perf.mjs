/**
 * Performance budget gate.
 *
 * Every threshold below is derived from a real measurement of the current build,
 * with a modest headroom margin — not an arbitrary round number. The baseline and
 * the reasoning are recorded next to each budget so a future change that blows the
 * budget is easy to attribute.
 *
 * Run: npm run verify:perf
 * Fail: exits 1 and prints which budget was exceeded and by how much.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const assets = resolve(dist, 'assets')

if (!existsSync(assets)) {
  console.error('dist/assets not found — run the build first')
  process.exit(1)
}

const sizeOf = (file) => statSync(join(assets, file)).size
const gzipOf = (file) => gzipSync(readFileSync(join(assets, file))).length
const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10

/** Assets referenced by a pre-rendered page's <head>/<body>. */
function pageAssets(pagePath) {
  const html = readFileSync(pagePath, 'utf8')
  const js = [...new Set([...html.matchAll(/src="\/(?:[\w-]+\/)?assets\/([^"]+\.js)"/g)].map((m) => m[1]))]
  const css = [...new Set([...html.matchAll(/href="\/(?:[\w-]+\/)?assets\/([^"]+\.css)"/g)].map((m) => m[1]))]
  return { js, css }
}

const sum = (files, fn) => files.reduce((total, file) => total + fn(file), 0)

// ---------------------------------------------------------------------------
// Budgets. Baseline measured on 2026-12-18 with the current build.
// ---------------------------------------------------------------------------
const BUDGETS = [
  {
    name: 'home first-load JS (gzip)',
    // baseline 19.2 kB after splitting yaml/qrcode/icons out of the shared
    // vendor chunk (was 128.6 kB when they were bundled together).
    limit: 30,
    unit: 'kB',
    measure: () => {
      const { js } = pageAssets(join(dist, 'zh/index.html'))
      return kb(sum(js, gzipOf))
    },
  },
  {
    name: 'home first-load CSS (gzip)',
    // baseline 7.4 kB (4 stylesheets: global, layout, home, grid).
    limit: 15,
    unit: 'kB',
    measure: () => {
      const { css } = pageAssets(join(dist, 'zh/index.html'))
      return kb(sum(css, gzipOf))
    },
  },
  {
    name: 'tool page extra JS (gzip)',
    // baseline: the tool chunk itself is lazy-loaded, so the HTML adds nothing;
    // budget covers a single tool chunk plus its shared helpers.
    limit: 60,
    unit: 'kB',
    measure: () => {
      const home = new Set(pageAssets(join(dist, 'zh/index.html')).js)
      let worst = 0
      for (const dir of readdirSync(join(dist, 'zh/tools'), { withFileTypes: true })) {
        if (!dir.isDirectory()) continue
        const file = join(dist, 'zh/tools', dir.name, 'index.html')
        if (!existsSync(file)) continue
        const extra = pageAssets(file).js.filter((f) => !home.has(f))
        worst = Math.max(worst, kb(sum(extra, gzipOf)))
      }
      return worst
    },
  },
  {
    name: 'largest single dependency chunk (gzip)',
    // baseline 285.5 kB (vendor-pdf). pdf-lib is the largest legitimate
    // dependency; it is loaded only by the two PDF tools.
    limit: 320,
    unit: 'kB',
    measure: () => {
      const chunks = readdirSync(assets).filter((f) => f.startsWith('vendor-') && f.endsWith('.js'))
      return kb(Math.max(...chunks.map(gzipOf)))
    },
  },
  {
    name: 'shared vendor chunk (gzip)',
    // baseline 82.5 kB — framework + i18n + router. Excludes yaml/qrcode/icons
    // by design so a single-tool dependency cannot tax every page.
    limit: 110,
    unit: 'kB',
    measure: () => {
      const chunk = readdirSync(assets).find(
        (f) => /^vendor-[^.]*\.js$/.test(f) && !/vendor-(pdf|xlsx|yaml|qrcode|icons)/.test(f),
      )
      return chunk ? kb(gzipOf(chunk)) : 0
    },
  },
  {
    name: 'home page must not load yaml/qrcode chunk',
    // These are single-tool dependencies; pulling them into first load would
    // double the home page weight for no benefit.
    limit: 0,
    unit: 'files',
    measure: () => {
      const { js } = pageAssets(join(dist, 'zh/index.html'))
      return js.filter((f) => /vendor-(yaml|qrcode|pdf|xlsx)/.test(f)).length
    },
  },
  {
    name: 'pre-rendered page HTML (gzip)',
    // baseline 8.1 kB for a tool page; guards against inlining whole bundles
    // or duplicating content into the markup.
    limit: 20,
    unit: 'kB',
    measure: () => {
      const worst = readdirSync(join(dist, 'zh/tools'), { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => join(dist, 'zh/tools', d.name, 'index.html'))
        .filter(existsSync)
        .map((f) => kb(gzipSync(readFileSync(f)).length))
      return Math.max(...worst)
    },
  },
  {
    name: 'total JS shipped (gzip)',
      // Measured 825.2 kB across 96 chunks. Of that, 534.5 kB is pdf-lib +
      // exceljs, which only FILE-001/002/003/004 and FILE-005 load. The remaining
      // ~290 kB is the framework plus ~90 per-tool chunks averaging 2 kB each, so
      // growth here is distributed rather than concentrated. The budget allows the
      // two heavy libraries to grow slightly and ~80 kB of new tool code; it is not
      // a target to grow toward.
      limit: 900,
    unit: 'kB',
    measure: () => kb(sum(readdirSync(assets).filter((f) => f.endsWith('.js')), gzipOf)),
  },
]

// ---------------------------------------------------------------------------
// Manual checks that cannot be automated here — recorded so they are not
// mistaken for covered ground.
// ---------------------------------------------------------------------------
const MANUAL_CHECKS = [
  '大文件处理时的实时内存占用（需 Chrome DevTools Memory 面板人工采集）',
  '移动端真机首屏渲染时间与 INP（需真实设备 + Lighthouse 现场测试）',
  'PDF 渲染 20 页时的主线程最长阻塞（需 Performance 面板人工分析）',
]

const results = []
let failed = 0

for (const budget of BUDGETS) {
  const actual = budget.measure()
  const ok = actual <= budget.limit
  if (!ok) failed += 1
  results.push({ ...budget, actual, ok })
}

const pad = (value, width) => String(value).padStart(width)
console.log('\nPerformance budget\n')
console.log('  status  actual      limit       budget')
console.log('  ' + '-'.repeat(62))
for (const r of results) {
  console.log(
    `  ${r.ok ? '✔     ' : '✖ FAIL'}  ${pad(r.actual, 7)} ${r.unit.padEnd(5)}  ${pad(r.limit, 6)} ${r.unit.padEnd(5)}  ${r.name}`,
  )
}

console.log('\nManual (not automatable):')
for (const item of MANUAL_CHECKS) console.log(`  · ${item}`)

if (failed) {
  console.error(`\n✖ ${failed} performance budget(s) exceeded`)
  for (const r of results.filter((x) => !x.ok)) {
    const over = Math.round((r.actual - r.limit) * 10) / 10
    console.error(`  - ${r.name}: ${r.actual} ${r.unit} > ${r.limit} ${r.unit} (over by ${over} ${r.unit})`)
  }
  process.exit(1)
}

console.log(`\n✔ all ${results.length} performance budgets satisfied`)