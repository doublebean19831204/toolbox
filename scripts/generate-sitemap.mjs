// Post-build SEO assets: sitemap.xml, robots.txt and a GitHub Pages 404 fallback.
// Runs after `vite-ssg build` as `npm run postbuild`.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Honour an override so callers that build into a scratch directory (e.g. the
// Pages sub-path verification) don't read the root-path build by mistake.
const dist = resolve(root, process.env.DIST_DIR ?? 'dist')
const catalog = JSON.parse(readFileSync(resolve(root, 'src/data/catalog.json'), 'utf8'))

// VITE_SITE_URL is the origin; VITE_BASE is the sub-path. Operators commonly
// paste them combined (`https://user.github.io/toolbox/` + `/toolbox/`), which
// produced `/toolbox/toolbox/sitemap.xml`. Strip any trailing base path once so
// the two values can never be concatenated twice.
const base = (process.env.VITE_BASE ?? '/').replace(/\/$/, '')
const configured = (process.env.VITE_SITE_URL ?? 'https://toolbox.example').replace(/\/$/, '')
const siteUrl = base && configured.endsWith(base) ? configured.slice(0, -base.length) : configured

if (!existsSync(dist)) {
  console.error('dist/ not found — run the build first')
  process.exit(1)
}

const locales = ['zh', 'en']
const paths = []

for (const locale of locales) {
  paths.push(`/${locale}/`)
  for (const page of ['tools', 'favorites', 'recent', 'about', 'privacy', 'terms', 'settings']) {
    // Favorites/recent/settings are user-specific and must not be indexed.
    if (['favorites', 'recent', 'settings'].includes(page)) continue
    paths.push(`/${locale}/${page}/`)
  }
  for (const category of catalog.categories) paths.push(`/${locale}/tools/${category.id}/`)
  for (const tool of catalog.tools) {
    if (tool.status !== 'available') continue
    paths.push(`/${locale}/tools/${tool.slug}/`)
  }
}

const url = (path) => `${siteUrl}${base}${path}`
const today = new Date().toISOString().slice(0, 10)

const entries = paths
  .map((path) => {
    const locale = path.split('/')[1]
    const other = locale === 'zh' ? 'en' : 'zh'
    const alternate = path.replace(`/${locale}/`, `/${other}/`)
    const priority = path.endsWith(`/${locale}/`) ? '1.0' : path.split('/').length === 4 ? '0.9' : '0.7'
    return [
      '  <url>',
      `    <loc>${url(path)}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      `    <changefreq>weekly</changefreq>`,
      `    <priority>${priority}</priority>`,
      `    <xhtml:link rel="alternate" hreflang="${locale === 'zh' ? 'zh-CN' : 'en'}" href="${url(path)}"/>`,
      `    <xhtml:link rel="alternate" hreflang="${locale === 'zh' ? 'en' : 'zh-CN'}" href="${url(alternate)}"/>`,
      '  </url>',
    ].join('\n')
  })
  .join('\n')

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`

writeFileSync(resolve(dist, 'sitemap.xml'), sitemap, 'utf8')

const robots = `# ToolBox - local-first online tools
User-agent: *
Allow: /

# User-specific pages hold no crawlable content.
Disallow: /*/favorites/
Disallow: /*/recent/
Disallow: /*/settings/

Sitemap: ${siteUrl}${base}/sitemap.xml
`
writeFileSync(resolve(dist, 'robots.txt'), robots, 'utf8')

// GitHub Pages serves 404.html for unknown paths. GitHub Pages cannot rewrite
// to index.html, so we redirect to the home page of the requested locale. Real
// routes never hit this file because every one is a pre-rendered directory.
// GitHub Pages cannot rewrite to index.html, so unknown paths get this file with
// a real 404 status. Redirecting to the home page would turn a 404 into a 200 and
// hide broken inbound links from crawlers — so we render an honest 404 page with
// links the visitor can follow instead.
const notFound = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>404 — 页面不存在 | ToolBox</title>
    <meta name="robots" content="noindex" />
    <style>
      :root { color-scheme: dark }
      body {
        margin: 0; min-height: 100vh; display: grid; place-items: center;
        background: #080b10; color: #e6edf3;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        text-align: center; padding: 24px;
      }
      p { color: #8b9aa9; font-size: 14px; margin: 0 0 18px }
      h1 { font-size: 22px; margin: 0 0 10px }
      .code { font-size: 64px; line-height: 1; color: #39ff88; opacity: .35; margin: 0 0 6px }
      a { color: #00e5ff; text-decoration: none; margin: 0 8px }
      a:hover { text-decoration: underline }
    </style>
  </head>
  <body>
    <main>
      <p class="code">404</p>
      <h1>页面不存在 / Page not found</h1>
      <p>你访问的地址可能已更改或被删除。<br />The requested URL was not found on this server.</p>
      <nav>
        <a href="${base}/zh/">中文首页</a>
        <a href="${base}/zh/tools/">全部工具</a>
        <a href="${base}/en/">English home</a>
        <a href="${base}/en/tools/">All tools</a>
      </nav>
    </main>
  </body>
</html>
`
writeFileSync(resolve(dist, '404.html'), notFound, 'utf8')

console.log(`✔ sitemap: ${paths.length} urls · robots.txt · 404.html`)