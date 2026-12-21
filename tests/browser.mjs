import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const base = process.argv[2] || 'http://localhost:5173/'
await mkdir('output/playwright', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  const shot = (name) => page.screenshot({ path: 'output/playwright/' + name + '.png' })
  const click = (key) => page.locator('[data-key=' + key + ']').tap()
  await page.goto(base)
  await page.locator('header').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await shot('portrait')
  await click('skins')
  assert.equal(await page.locator('.choice:disabled').count(), 3)
  await click('skin0')
  await click('start')
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: x ? [{ x, y }] : [] })
  await touch('Start', 160, 645)
  await page.waitForFunction(
    () => Number(document.querySelector('.score strong')?.textContent) > 0,
    null,
    { timeout: 5000 },
  )
  await touch('Move', 235, 520)
  await shot('combat')
  await touch('End')
  await page.getByText('换弹中').waitFor({ timeout: 2000 })
  await click('pause')
  await click('resume')
  await click('pause')
  await click('home')
  await page.reload()
  assert.ok(Number(await page.locator('.record strong').textContent()) > 0)
  for (const [width, height] of [
    [768, 1024],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(450)
    await shot(String(width))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
