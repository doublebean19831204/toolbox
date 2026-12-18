import { expect, test, type Page } from '@playwright/test'

/**
 * Pre-rendered HTML is inert until Vue hydrates, so every interaction test waits
 * for the `data-hydrated` flag that main.ts sets after mount. Without this, a
 * click can land on markup that has no listeners yet.
 */
async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
}

test.describe('navigation', () => {
  test('home renders pre-rendered hero and tool index', async ({ page }) => {
    await page.goto('/zh/')
    await expect(page.locator('h1')).toContainText('赛博终端式在线工具集')
    // The index links every available tool, which proves SSG emitted content.
    await expect(page.locator('.index a')).toHaveCount(58)
  })

  test('deep link to a tool survives a full page load', async ({ page }) => {
    await page.goto('/zh/tools/json-formatter/')
    await expect(page.locator('h1')).toHaveText('JSON 格式化')
    await expect(page.locator('textarea')).toHaveCount(2)
  })

  test('language switch changes content and URL', async ({ page }) => {
    await page.goto('/zh/tools/base64/')
    await expect(page.locator('h1')).toHaveText('Base64 编解码')
    await page.goto('/en/tools/base64/')
    await expect(page.locator('h1')).toHaveText('Base64 Encoder/Decoder')
  })

  test('category page lists only its own tools', async ({ page }) => {
    await page.goto('/zh/tools/text/')
    await expect(page.locator('h1')).toHaveText('文本处理')
    await expect(page.locator('.card')).toHaveCount(9)
  })

  test('unknown route renders the 404 view', async ({ page }) => {
    await page.goto('/zh/tools/not-a-real-tool/')
    await expect(page.locator('.notfound__code')).toHaveText('404')
  })
})

test.describe('tool behaviour', () => {
  test('JSON formatter validates and formats', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/json-formatter/')
    await page.locator('textarea').first().fill('{"a":1,"b":[2,3]}')
    await page.getByRole('button', { name: '执行' }).last().click()
    await expect(page.locator('textarea').nth(1)).toHaveValue(/{\n\s+"a": 1/)
  })

  test('JSON formatter reports the error position', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/json-formatter/')
    await page.locator('textarea').first().fill('{"a":}')
    await page.getByRole('button', { name: '执行' }).last().click()
    await expect(page.locator('.tb-error')).toContainText(/line \d+, column \d+/)
  })

  test('password generator always produces the requested length', async ({ page }) => {
    await gotoHydrated(page, '/en/tools/password-generator/')
    const values = page.locator('.pw__value')
    await expect(values.first()).toBeVisible()
    const text = (await values.first().textContent()) ?? ''
    expect(text).toHaveLength(20)
  })

  test('timestamp converter handles a known epoch', async ({ page }) => {
    await gotoHydrated(page, '/en/tools/timestamp-converter/')
    await page.locator('.row input').first().fill('0')
    await page.locator('.row button', { hasText: 'Run' }).first().click()
    await expect(page.locator('.facts')).toContainText('1970-01-01T00:00:00.000Z')
  })

  test('planned tool shows an explanation instead of a broken UI', async ({ page }) => {
    await page.goto('/zh/tools/whois-lookup/')
    await expect(page.locator('.planned')).toContainText('正在开发中')
    await expect(page.locator('textarea')).toHaveCount(0)
  })
})

test.describe('favorites and history', () => {
  test('favoriting persists across a reload', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/base64/')
    await page.locator('.head__fav').click()
    await expect(page.locator('.head__fav')).toHaveClass(/is-active/)
    await page.reload()
    await expect(page.locator('.head__fav')).toHaveClass(/is-active/)
    await page.goto('/zh/favorites/')
    await expect(page.locator('.card')).toHaveCount(1)
  })

  test('recently used tools appear on the recent page', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/uuid-generator/')
    // The tool records history once its component is live.
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('tb:recent') ?? ''), { timeout: 5000 })
      .toContain('GEN-002')
    await page.goto('/zh/recent/')
    await expect(page.locator('.card')).toHaveCount(1)
  })
})

test.describe('search', () => {
  test('slash opens the palette and Enter opens the first hit', async ({ page }) => {
    await gotoHydrated(page, '/zh/')
    await page.keyboard.press('/')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.type('uuid')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/zh\/tools\/uuid-generator\/$/)
  })

  test('Escape closes the palette', async ({ page }) => {
    await gotoHydrated(page, '/zh/')
    await page.keyboard.press('/')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})

test.describe('theme', () => {
  test('light theme applies and persists', async ({ page }) => {
    await gotoHydrated(page, '/zh/settings/')
    await page.locator('.segmented').first().getByRole('button', { name: '浅色' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })
})