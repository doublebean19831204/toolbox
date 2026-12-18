import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Visual regression suite.
 *
 * Two distinct values here, and they are gated differently:
 *
 *   1. Layout invariants asserted in code — no horizontal overflow, no clipped
 *      text, no overlapping controls, WCAG AA contrast. These run everywhere,
 *      including CI, because they are platform-independent.
 *
 *   2. Screenshot comparison against committed baselines. These are a
 *      developer tool: full-page screenshots are not portable across operating
 *      systems (measured on a real Linux CI run: identical markup produced a
 *      1px height difference and ~3-4% pixel difference versus the
 *      Windows-authored baselines, purely from font metrics). Playwright fails
 *      immediately when image dimensions differ, so a pixel-ratio tolerance
 *      cannot absorb it.
 *
 *      In CI the baselines for that platform usually do not exist, so the
 *      comparison is skipped rather than made to pass by relaxing thresholds.
 *      Locally, compare and update with:
 *        npm run test:visual            # compare
 *        npm run test:visual:update     # rewrite baselines for this platform
 */

const STABLE_CSS = `
  *, *::before, *::after {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
  }
`

const SHOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '__screenshots__')

/**
 * Compares a screenshot when a baseline for this platform+project exists.
 *
 * Baselines are inherently platform-specific: full-page screenshots from an
 * identical DOM differ by ~1px in height and 3-4% of pixels between Windows and
 * Linux due to font metrics, and Playwright fails outright when image dimensions
 * differ. So a missing baseline is reported as a skip rather than being made to
 * pass by loosening thresholds.
 *
 * Update baselines for the current platform with:
 *   npm run test:visual:update
 */
async function compareScreenshot(page: Page, name: string, testInfo: TestInfo) {
  // `snapshotPathTemplate` already injects {platform} and {projectName}, so the
  // baseline filename here is the bare logical name (e.g. "home-zh"), and the
  // resolved path is `__screenshots__/<platform>-<project>-home-zh.png`.
  const updating = Boolean(process.env.VISUAL_UPDATE)
  if (!updating && !existsSync(baselinePath(name, testInfo))) {
    testInfo.skip(true, `no baseline for ${process.platform}/${testInfo.project.name}: ${name}`)
    return
  }
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })
}

/** Mirrors snapshotPathTemplate so the existence check matches what Playwright writes. */
function baselinePath(name: string, testInfo: TestInfo) {
  return join(SHOT_DIR, `${process.platform}-${testInfo.project.name}-${name}.png`)
}

async function prepare(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
  await page.addStyleTag({ content: STABLE_CSS })
  // Freeze the footer year so baselines survive New Year.
  await page.evaluate(() => {
    document.querySelectorAll('.ftr__bottom span').forEach((el) => {
      el.textContent = el.textContent?.replace(/\d{4}/, '2026') ?? ''
    })
  })
}

/** Layout invariants applied to every captured page. */
async function expectNoLayoutDefects(page: Page, label: string) {
  const defects = await page.evaluate(() => {
    const problems: string[] = []

    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) {
      problems.push(
        `horizontal overflow: scrollWidth ${document.documentElement.scrollWidth} > clientWidth ${document.documentElement.clientWidth}`,
      )
    }

    const viewport = document.documentElement.clientWidth
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el)
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') continue
      if (style.position === 'fixed') continue
      const rect = el.getBoundingClientRect()
      if (rect.width > viewport + 2 && rect.height > 0) {
        problems.push(`element wider than viewport: ${el.tagName}.${String(el.className).slice(0, 40)}`)
      }
    }

    for (const el of document.querySelectorAll('h1, h2, h3, .tb-btn, .card__title')) {
      const style = getComputedStyle(el)
      if (style.textOverflow === 'ellipsis') continue
      if (el.scrollHeight > el.clientHeight + 2 && style.overflow === 'hidden') {
        problems.push(`clipped text: ${el.tagName} "${(el.textContent ?? '').slice(0, 30)}"`)
      }
    }

    const controls = [...document.querySelectorAll('button, a.tb-btn')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    })
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const a = controls[i].getBoundingClientRect()
        const b = controls[j].getBoundingClientRect()
        if (
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4
        ) {
          problems.push(
            `overlapping controls: "${(controls[i].textContent ?? '').trim().slice(0, 20)}" / "${(controls[j].textContent ?? '').trim().slice(0, 20)}"`,
          )
        }
      }
    }

    return problems
  })

  expect(defects, `${label}: layout defects`).toEqual([])
}

/** WCAG AA contrast for visible body text against its own background. */
async function expectReadableText(page: Page, label: string) {
  const result = await page.evaluate(() => {
    const parse = (value: string) => {
      const match = /rgba?\(([^)]+)\)/.exec(value)
      if (!match) return null
      const [r, g, b, a = '1'] = match[1].split(',').map((v) => v.trim())
      return { r: +r, g: +g, b: +b, a: +a }
    }
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const channel = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const backgroundOf = (el: Element) => {
      let node: Element | null = el
      while (node) {
        const bg = parse(getComputedStyle(node).backgroundColor)
        if (bg && bg.a > 0.9) return bg
        node = node.parentElement
      }
      return { r: 8, g: 11, b: 16 }
    }

    const problems: string[] = []
    let checked = 0
    for (const el of document.querySelectorAll('p, li, .card__desc, .tb-hint, .facts dd, .facts dt')) {
      const text = (el.textContent ?? '').trim()
      if (text.length < 3) continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const fg = parse(getComputedStyle(el).color)
      if (!fg) continue
      const bg = backgroundOf(el)
      const l1 = luminance(fg)
      const l2 = luminance(bg)
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      checked += 1
      const isDim = el.classList.contains('tb-hint')
      const min = isDim ? 3 : 4.5
      if (ratio < min) problems.push(`${el.tagName}."${text.slice(0, 24)}" ${ratio.toFixed(2)}:1 < ${min}:1`)
    }
    return { problems: problems.slice(0, 8), checked }
  })

  expect(result.checked, `${label}: no text samples found`).toBeGreaterThan(0)
  expect(result.problems, `${label}: contrast failures`).toEqual([])
}

test.describe('desktop', () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop viewport only')
    void page
  })
  // Project filtering is done per-test via testInfo inside the test body below.

  test('home — zh', async ({ page }, testInfo) => {
    await prepare(page, '/zh/')
    await expectNoLayoutDefects(page, 'home/zh')
    await expectReadableText(page, 'home/zh')
    await compareScreenshot(page, 'home-zh', testInfo)
  })

  test('home — en', async ({ page }, testInfo) => {
    await prepare(page, '/en/')
    await expectNoLayoutDefects(page, 'home/en')
    await expectReadableText(page, 'home/en')
    await compareScreenshot(page, 'home-en', testInfo)
  })

  test('tools index', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/')
    await expectNoLayoutDefects(page, 'tools/zh')
    await compareScreenshot(page, 'tools-zh', testInfo)
  })

  test('category page', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/developer/')
    await expectNoLayoutDefects(page, 'category/zh')
    await compareScreenshot(page, 'category-developer-zh', testInfo)
  })

  test('tool page with output — dark', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/json-formatter/')
    await page.locator('textarea').first().fill('{"a":1,"b":[2,3]}')
    await page.getByRole('button', { name: '执行' }).last().click()
    await expect(page.locator('textarea').nth(1)).toHaveValue(/a/)
    await expectNoLayoutDefects(page, 'tool/json/dark')
    await expectReadableText(page, 'tool/json/dark')
    await compareScreenshot(page, 'tool-json-dark', testInfo)
  })

  test('tool page — light theme', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/json-formatter/')
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light'
    })
    await page.locator('textarea').first().fill('{"a":1,"b":[2,3]}')
    await page.getByRole('button', { name: '执行' }).last().click()
    await expect(page.locator('textarea').nth(1)).toHaveValue(/a/)
    await expectNoLayoutDefects(page, 'tool/json/light')
    // Contrast is the specific risk in light theme.
    await expectReadableText(page, 'tool/json/light')
    await compareScreenshot(page, 'tool-json-light', testInfo)
  })

  test('search palette', async ({ page }, testInfo) => {
    await prepare(page, '/zh/')
    await page.keyboard.press('/')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.type('json')
    await expect(page.locator('.search__item').first()).toBeVisible()
    await compareScreenshot(page, 'search-zh', testInfo)
  })

  test('planned tool page', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/whois-lookup/')
    await expect(page.locator('.planned')).toBeVisible()
    await expectNoLayoutDefects(page, 'planned/zh')
    await compareScreenshot(page, 'tool-planned-zh', testInfo)
  })

  test('404 page', async ({ page }, testInfo) => {
    // `vite preview` serves the SPA shell for unknown paths; the real 404 status
    // is asserted in tests/e2e/pages-subpath.spec.ts.
    await page.goto('/zh/tools/not-a-real-tool/')
    await expect(page.locator('.notfound__code')).toHaveText('404')
    await page.addStyleTag({ content: STABLE_CSS })
    await compareScreenshot(page, '404-zh', testInfo)
  })
})

test.describe('mobile', () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile viewport only')
    void page
  })

  test('home', async ({ page }, testInfo) => {
    await prepare(page, '/zh/')
    await expectNoLayoutDefects(page, 'home/zh/mobile')
    await expectReadableText(page, 'home/zh/mobile')
    await compareScreenshot(page, 'home-zh', testInfo)
  })

  test('tools index', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/')
    await expectNoLayoutDefects(page, 'tools/zh/mobile')
    await compareScreenshot(page, 'tools-zh', testInfo)
  })

  test('tool page', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/base64/')
    await expectNoLayoutDefects(page, 'tool/base64/mobile')
    await compareScreenshot(page, 'tool-base64-zh', testInfo)
  })

  test('tool page with output — dark', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/json-formatter/')
    await page.locator('textarea').first().fill('{"a":1}')
    await page.getByRole('button', { name: '执行' }).last().click()
    await expect(page.locator('textarea').nth(1)).toHaveValue(/a/)
    await expectNoLayoutDefects(page, 'tool/json/mobile')
    await compareScreenshot(page, 'tool-json-dark', testInfo)
  })

  test('tool page — light theme', async ({ page }, testInfo) => {
    await prepare(page, '/zh/tools/json-formatter/')
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light'
    })
    await expectNoLayoutDefects(page, 'tool/json/light/mobile')
    await expectReadableText(page, 'tool/json/light/mobile')
    await compareScreenshot(page, 'tool-json-light', testInfo)
  })

  test('navigation menu', async ({ page }, testInfo) => {
    await prepare(page, '/zh/')
    await page.locator('.hdr__burger').click()
    await expect(page.locator('.hdr__mobile')).toBeVisible()
    await compareScreenshot(page, 'nav-menu', testInfo)
  })
})