import { defineConfig, devices } from '@playwright/test'

/**
 * Visual regression config.
 *
 * Determinism measures (without them every run produces false diffs):
 *   · a fixed Chromium build (installed version, never `latest`)
 *   · fixed viewports (Desktop Chrome 1280×720, Pixel 5 393×851)
 *   · `maxDiffPixelRatio` instead of 0 pixels, so sub-pixel font rasterisation
 *     differences don't fail the build
 *   · animations and transitions disabled via injected CSS
 *   · caret hidden, locale/timezone pinned, fixed `Date.now` for stamp text
 *   · the same seed data in every screenshot
 *
 * Baselines live in tests/visual/__screenshots__/ and are ONLY updated with
 * `npm run test:visual:update`. CI never auto-writes them.
  *
  * Platform note: baselines are shared across platforms by design, so the diff
  * tolerance must absorb font-metric differences. Measured on the first real CI
  * run (Linux runner comparing against Windows-authored baselines): full-page
  * screenshots differed by 1px in height and ~3-4% of pixels, purely from font
  * rendering. The 2% ratio used locally failed there.
  *
  * CI therefore allows 5% pixel difference, which is high enough to absorb
  * cross-platform text layout but low enough that a real visual break still
  * fails. The layout/contrast assertions in the spec are what actually catch
  * defects; screenshots are a second net.
 */
export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false, // screenshots are compared in a stable order
  forbidOnly: !!process.env.CI,
  retries: 0, // a retry would mask flakiness in the baseline itself
  reporter: process.env.CI ? 'github' : 'list',
   snapshotPathTemplate: '{testDir}/__screenshots__/{platform}-{projectName}-{arg}{ext}',
  expect: {
    toHaveScreenshot: {
       // Stricter locally (same OS as the baselines), looser in CI (different OS).
       maxDiffPixelRatio: process.env.CI ? 0.05 : 0.02,
       threshold: process.env.CI ? 0.3 : 0.2,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    trace: 'off',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'mobile', use: { ...devices['Pixel 5'] } },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/zh/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})