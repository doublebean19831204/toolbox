import { defineConfig, devices } from '@playwright/test'

/**
 * E2E config for the GitHub Pages **sub-path** deployment shape.
 *
 * Serves the isolated `dist-pages/` build through `scripts/serve-subpath.mjs` —
 * a small static server that 404s outside the base path and serves 404.html with
 * a 404 status, exactly like Pages does.
 *
 * Run `npm run verify:pages` first to produce `dist-pages/`.
 *
 * The base must match the repository name, so it is read from PAGES_REPO rather
 * than hard-coded: a literal '/toolbox/' silently fails on any other repo name.
 */
const BASE = `/${process.env.PAGES_REPO ?? 'toolbox'}/`
const PORT = 4174

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: ['**/pages-subpath.spec.ts'],
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
      // Playwright resolves a leading '/' against the origin only, dropping any
      // path in baseURL. Tests therefore build absolute URLs with `path()`.
      baseURL: `http://localhost:${PORT}`,
  },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node scripts/serve-subpath.mjs --base ${BASE} --port ${PORT}`,
      // Readiness probe must hit a path that exists under the sub-path.
    url: `http://localhost:${PORT}${BASE}zh/`,
      reuseExistingServer: false,
    timeout: 60_000,
  },
})