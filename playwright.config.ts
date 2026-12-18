import { defineConfig, devices } from '@playwright/test'

// E2E runs against the real SSG output, so a broken pre-render or router
// regression is caught the same way a visitor would experience it.
export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: ['**/pages-subpath.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
      baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 5'] } },
  ],
  webServer: {
    command: 'npm run preview',
      url: 'http://localhost:4173/zh/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})