/**
 * Serves `dist/` under a sub-path, mimicking a GitHub Pages project site
 * (`https://user.github.io/<repo>/`). `vite preview` cannot do this, so a tiny
 * static server is used for the sub-path E2E run.
 *
 * Usage: node scripts/serve-subpath.mjs [--base /toolbox/] [--port 4174]
 */

import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, extname, join, normalize, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Defaults to the isolated sub-path build produced by scripts/verify-pages.mjs.
const DIST_DIR = process.env.SSG_OUT_DIR ?? 'dist-pages'
const dist = resolve(root, DIST_DIR)

const args = process.argv.slice(2)
const argValue = (flag, fallback) => {
  const index = args.indexOf(flag)
  return index === -1 ? fallback : args[index + 1]
}

const base = (argValue('--base', '/toolbox/') ?? '/toolbox/').replace(/\/?$/, '/')
const port = Number(argValue('--port', '4174'))

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])

  // Anything outside the base path is a 404 — exactly what Pages does for a
  // project site served at /<repo>/.
  if (!url.startsWith(base)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Not found (outside base path)')
    return
  }

  const rel = normalize(url.slice(base.length)).replace(/^([/\\])+/, '')
  let file = join(dist, rel)

    // Directory requests resolve to index.html, like Pages does. A directory
    // without index.html is a 404, not a 403/500.
    if (existsSync(file) && statSync(file).isDirectory()) {
      const indexFile = join(file, 'index.html')
      file = existsSync(indexFile) ? indexFile : file
    }

    if (!existsSync(file) || (existsSync(file) && statSync(file).isDirectory())) {
    // Pages serves 404.html with a 404 status for unknown paths.
    const notFound = join(dist, '404.html')
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
    res.end(existsSync(notFound) ? readFileSync(notFound) : 'Not found')
    return
  }

  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
})

server.listen(port, '127.0.0.1', () => {
  console.log(`serving dist/ under ${base} at http://localhost:${port}${base}`)
})