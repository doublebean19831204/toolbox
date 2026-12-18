import { test as base, expect, type Page } from '@playwright/test'

/**
 * Runtime GitHub Pages sub-path tests.
 *
 * `scripts/verify-pages.mjs` audits the built files statically. This spec proves
 * the *running* app works when served from a sub-directory.
 *
 * Driven by `playwright.pages.config.ts`, which derives the base from PAGES_REPO
 * (the repository name) and serves dist-pages/ under it.
 */

const BASE = `/${process.env.PAGES_REPO ?? 'toolbox'}/`

/** Absolute URL under the served sub-path; Playwright's baseURL keeps only the origin. */
const url = (route: string) => `${BASE.replace(/\/$/, '')}${route}`

async function gotoHydrated(page: Page, route: string) {
  await page.goto(url(route))
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
}

base.describe('GitHub Pages sub-path runtime', () => {
  base('home loads its JS/CSS from the sub-path and hydrates', async ({ page }) => {
    const failed: string[] = []
    page.on('requestfailed', (req) => failed.push(`${req.url()} ${req.failure()?.errorText ?? ''}`))
    page.on('response', (res) => {
      if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`)
    })

    await gotoHydrated(page, '/zh/')
    await expect(page.locator('h1')).toContainText('赛博终端式在线工具集')

    // No 404s for assets: proves base-relative URLs are correct.
    expect(failed.filter((f) => /\/assets\//.test(f))).toEqual([])
  })

  base('deep link to a tool survives a hard refresh', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/json-formatter/')
    await page.reload()
    await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
    await expect(page.locator('h1')).toHaveText('JSON 格式化')
    await expect(page.locator('textarea')).toHaveCount(2)
  })

  base('category page and tool page are directly addressable', async ({ page }) => {
    await gotoHydrated(page, '/en/tools/text/')
    await expect(page.locator('h1')).toHaveText('Text')
    await expect(page.locator('.card')).toHaveCount(9)

      await page.goto(url('/en/tools/text-diff/'))
    await expect(page.locator('h1')).toHaveText('Text Diff')
  })

  base('client-side navigation keeps the sub-path', async ({ page }) => {
    await gotoHydrated(page, '/zh/')
    await page.locator('.cats a').first().click()
    await expect(page).toHaveURL(new RegExp(`${BASE.replace(/\//g, '\\/')}zh/tools/developer/`))
    await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
  })

  base('unknown route inside the sub-path returns a real 404 page', async ({ page }) => {
      // GitHub Pages serves 404.html with a 404 status. It must not redirect to the
      // home page, which would report 200 and hide broken inbound links.
      const response = await page.goto(url('/zh/tools/definitely-not-a-tool/'))
      expect(response?.status()).toBe(404)
      // `locator('title').textContent()` is empty for a non-SPA document; page.title()
      // reads the rendered value.
      expect(await page.title()).toContain('404')
      await expect(page.locator('h1')).toContainText('页面不存在')
      // The page must still be usable: real links back into the app.
      await expect(page.locator('nav a')).toHaveCount(4)
  })

  base('search palette works from a sub-path deployment', async ({ page }) => {
    await gotoHydrated(page, '/zh/')
    await page.keyboard.press('/')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.type('uuid')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp(`${BASE.replace(/\//g, '\\/')}zh/tools/uuid-generator/`))
  })

  base('favicon and sitemap are reachable', async ({ page, request }) => {
      const favicon = await request.get(url('/favicon.svg'))
    expect(favicon.status()).toBe(200)

      const sitemap = await request.get(url('/sitemap.xml'))
    expect(sitemap.status()).toBe(200)
    expect(await sitemap.text()).toContain('/zh/tools/json-formatter/')

      const robots = await request.get(url('/robots.txt'))
    expect(robots.status()).toBe(200)

    void page
      void BASE
  })
})