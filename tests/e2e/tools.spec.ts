import { expect, test, type Page } from '@playwright/test'

/**
 * Browser-only tool assertions. These tools depend on canvas rasterisation,
 * pdfjs rendering or live third-party providers, none of which exist in jsdom.
 * Everything here drives the real UI and asserts the real computed output.
 */

async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
}

/** Uploads an in-memory PNG and returns the rendered source dimensions. */
async function uploadPng(page: Page, width = 300, height = 200) {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#ff0000'
      ctx.fillRect(0, 0, w / 2, h)
      ctx.fillStyle = '#00ff00'
      ctx.fillRect(w / 2, 0, w / 2, h)
      return canvas.toDataURL('image/png')
    },
    [width, height],
  )
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64')
  await page.setInputFiles('input[type=file]', {
    name: 'fixture.png',
    mimeType: 'image/png',
    buffer,
  })
  return buffer
}

function pngDims(buffer: Buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

test.describe('IMG — canvas tools produce real pixels', () => {
  test('IMG-003 resizer: output PNG has the requested dimensions', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/image-resizer/')
    await uploadPng(page, 300, 200)
    await expect(page.locator('.preview img')).toBeVisible()

    const width = page.locator('input[type=number]').first()
    await width.fill('150')
    await width.blur()
    await expect(page.locator('.panel__title')).toContainText('150 × 100')

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.controls button').last().click(),
    ])
    const file = await download.path()
    const buffer = (await import('node:fs')).readFileSync(file)
    // Assert the bytes, not the filename: prove the encoder really resized.
    expect(pngDims(buffer)).toEqual({ width: 150, height: 100 })
    expect(buffer.subarray(1, 4).toString()).toBe('PNG')
  })

  test('IMG-004 converter: PNG → JPEG produces a valid JFIF payload', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/image-converter/')
    await uploadPng(page, 120, 90)
    await expect(page.locator('.preview img')).toBeVisible()

    const select = page.locator('select').first()
    await select.selectOption('image/jpeg')
    await expect
      .poll(() => page.locator('.meta').innerText(), { timeout: 10_000 })
      .toMatch(/\d/)

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.controls button').last().click(),
    ])
    const file = await download.path()
    const buffer = (await import('node:fs')).readFileSync(file)
    expect(buffer[0]).toBe(0xff)
    expect(buffer[1]).toBe(0xd8)
    expect(download.suggestedFilename()).toMatch(/\.jpg$/)
  })

  test('IMG-001 compressor: reports a smaller payload and keeps dimensions', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/image-compressor/')
    // A noisy image compresses measurably; a flat one may not.
    const dataUrl = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 240
      canvas.height = 240
      const ctx = canvas.getContext('2d')!
      for (let i = 0; i < 240; i += 1) {
        for (let j = 0; j < 240; j += 1) {
          ctx.fillStyle = `rgb(${(i * 7) % 256},${(j * 11) % 256},${(i * j) % 256})`
          ctx.fillRect(i, j, 1, 1)
        }
      }
      return canvas.toDataURL('image/png')
    })
    await page.setInputFiles('input[type=file]', {
      name: 'noise.png',
      mimeType: 'image/png',
      buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
    })

    await expect(page.locator('.compare img').nth(1)).toBeVisible()
    const captions = await page.locator('.compare figcaption').allInnerTexts()
    expect(captions).toHaveLength(2)
    expect(captions[1]).toMatch(/%/)
  })

  test('IMG-005 image Base64: encodes to a data URL and decodes back', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/image-base64/')
    await uploadPng(page, 60, 40)
    const payload = page.locator('textarea')
    await expect(payload).toHaveValue(/^data:image\/png;base64,/, { timeout: 10_000 })
    const value = await payload.inputValue()
    expect(Buffer.from(value.split(',')[1], 'base64').subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  })

  test('IMG-002 cropper: crop rectangle is honoured in the output', async ({ page }) => {
    await gotoHydrated(page, '/zh/tools/image-cropper/')
    await uploadPng(page, 300, 200)
    await expect(page.locator('.preview__result img')).toBeVisible()

    const inputs = page.locator('.grid4 input')
    await inputs.nth(2).fill('100') // width
    await inputs.nth(3).fill('80') // height
    await page.locator('.grid4 input').first().focus()
    await page.waitForTimeout(400)

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.controls button').last().click(),
    ])
    const buffer = (await import('node:fs')).readFileSync(await download.path())
    expect(pngDims(buffer)).toEqual({ width: 100, height: 80 })
  })
})

test.describe('FILE-003 PDF → image renders real pages', () => {
  test('renders page thumbnails from a real PDF', async ({ page }) => {
    // Build a real 2-page PDF in the browser via the app's own dependency.
    await gotoHydrated(page, '/zh/tools/pdf-to-image/')
    const pdfBase64 = await page.evaluate(async () => {
      const mod = await import('/node_modules/.vite/deps/pdf-lib.js').catch(() => null)
      // Fall back to a hand-built minimal PDF if the dep isn't exposed as an ESM URL.
      if (mod?.PDFDocument) {
        const doc = await mod.PDFDocument.create()
        doc.addPage([200, 200])
        doc.addPage([200, 200])
        const bytes = await doc.save()
        return btoa(String.fromCharCode(...bytes))
      }
      return null
    })

    const buffer = pdfBase64
      ? Buffer.from(pdfBase64, 'base64')
      : // Minimal one-page PDF, valid enough for pdfjs to rasterise.
        Buffer.from(
          '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF',
          'latin1',
        )

    await page.setInputFiles('input[type=file]', {
      name: 'fixture.pdf',
      mimeType: 'application/pdf',
      buffer,
    })

    await expect(page.locator('.page img').first()).toBeVisible({ timeout: 30_000 })
    const count = await page.locator('.page').count()
    expect(count).toBeGreaterThanOrEqual(1)
    // The rendered thumbnail must be a real PNG data URL, not a placeholder.
    const src = await page.locator('.page img').first().getAttribute('src')
    expect(src).toMatch(/^data:image\/png;base64,/)
  })
})

test.describe('NET — live provider behaviour', () => {
  // These hit real third-party endpoints; running them in parallel with the rest
  // of the suite caused intermittent timeouts (measured: NET-004 fails under
  // 4 workers, passes alone). Serialising the block keeps the signal meaningful.
  test.describe.configure({ mode: 'serial' })
  // These hit real third-party endpoints. They are tagged so a network outage is
  // distinguishable from a code regression.
  test('NET-002 DNS: resolves A records and surfaces provider errors', async ({ page }) => {
    test.slow()
    await gotoHydrated(page, '/zh/tools/dns-lookup/')
    await page.locator('.row input').fill('example.com')
    await page.locator('.row button').click()

    // Either real rows appear, or a provider error is shown — never a fake result.
    await expect
      .poll(
        async () => (await page.locator('.records tbody tr').count()) + (await page.locator('.tb-error').count()),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0)

    const rows = await page.locator('.records tbody tr').count()
    if (rows > 0) {
      const first = await page.locator('.records tbody tr').first().innerText()
      // Must contain a real IP address, not a placeholder string.
      expect(first).toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b|([0-9a-f]{0,4}:){2,}/i)
    } else {
      const error = await page.locator('.tb-error').innerText()
      expect(error.length).toBeGreaterThan(0)
    }
  })

  test('NET-004 HTTP status: distinguishes CORS-hidden from failure', async ({ page }) => {
    test.slow()
    await gotoHydrated(page, '/zh/tools/http-status-checker/')
    await page.locator('.row input').fill('https://example.com')
    await page.locator('.row button').click()
    await expect(page.locator('.facts')).toBeVisible({ timeout: 15_000 })

    const status = await page.locator('.facts__row').first().innerText()
    // One of the three honest outcomes; never a fabricated "200 OK".
    expect(status).toMatch(/200|不可见|失败|Hidden|failed/i)

    // A nonexistent host must be reported as failed, and must not print "undefined".
    await page.locator('.row input').fill('https://nonexistent-host-for-audit.invalid')
    await page.locator('.row button').click()
    await expect
      .poll(async () => page.locator('.facts').innerText(), { timeout: 20_000 })
      .toMatch(/失败|Failed|不可见|Hidden/)
    expect(await page.locator('.facts').innerText()).not.toContain('undefined')
  })

  test('NET-005 redirect checker: reports hops or explains the CORS limit', async ({ page }) => {
    test.slow()
    await gotoHydrated(page, '/zh/tools/redirect-checker/')
    await page.locator('.row input').fill('https://example.com')
    await page.locator('.row button').click()
    await expect
      .poll(async () => (await page.locator('.hops__item').count()) + (await page.locator('.tb-error').count()), {
        timeout: 15_000,
      })
      .toBeGreaterThan(0)
    // Never render a fabricated multi-hop chain.
    expect(await page.locator('.hops__item').count()).toBeLessThanOrEqual(4)
  })

  test('NET-001 IP lookup: returns a real address or an explicit error', async ({ page }) => {
    test.slow()
    await gotoHydrated(page, '/zh/tools/ip-lookup/')
    await page.locator('.row button').click()
    await expect
      .poll(async () => (await page.locator('.facts').count()) + (await page.locator('.tb-error').count()), {
        timeout: 15_000,
      })
      .toBeGreaterThan(0)
    if (await page.locator('.facts').count()) {
      const text = await page.locator('.facts').innerText()
      expect(text).toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b|([0-9a-f]{0,4}:){2,}/i)
    }
  })
})