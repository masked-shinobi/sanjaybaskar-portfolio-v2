// Optional renderer regression check against an already running production app.
// See README.md for the temporary test-only Playwright installation.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const url = process.env.GLASS_TEST_URL || 'http://localhost:3000/'
const browser = await chromium.launch({
  headless: true,
  ...(process.env.GLASS_CHROMIUM_PATH && {executablePath: process.env.GLASS_CHROMIUM_PATH}),
  ...(process.env.GLASS_CHROMIUM_ARGS && {args: JSON.parse(process.env.GLASS_CHROMIUM_ARGS)})
})

try {
  for (const viewport of [{width: 1440, height: 900}, {width: 390, height: 844}]) {
    const context = await browser.newContext({viewport, hasTouch: viewport.width < 600})
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => {if (m.type() === 'error') errors.push(m.text())})
    await page.addInitScript(() => {
      window.glassViolations = []
      document.addEventListener('securitypolicyviolation', e => glassViolations.push(e.violatedDirective))
      window.glassTransitions = []
      const raf = window.requestAnimationFrame.bind(window)
      // Artificially slow animation frames only during stress. This exercises
      // the real adaptive graphics engine, without changing its thresholds.
      window.requestAnimationFrame = cb => window.glassSlow ? setTimeout(() => raf(cb), 36) : raf(cb)
      document.addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => glassTransitions.push(document.body.dataset.graphics))
          .observe(document.body, {attributes: true, attributeFilter: ['data-graphics']})
      })
    })

    const response = await page.goto(url, {waitUntil: 'domcontentloaded'})
    assert.equal(response.status(), 200)
    assert.ok(response.headers()['content-security-policy'], 'test against the secured Next.js route')
    const active = () => page.waitForFunction(() => {
      const filter = getComputedStyle(document.querySelector('.hero')).backdropFilter
      const id = filter.match(/#(rf\d+)/)?.[1]
      const svg = id && document.getElementById(id)
      return svg?.querySelector('feDisplacementMap') &&
        svg.querySelector('feImage')?.getAttribute('href')?.startsWith('data:image/png') &&
        getComputedStyle(document.querySelector('#dock')).backdropFilter.includes('#lg')
    }, {}, {timeout: 20000, polling: 100})
    await active()

    // High -> balanced -> temporary performance, or balanced -> performance
    // on touch devices. Real SVG displacement must return after settling.
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        window.glassSlow = true
        window.glassPulse = setInterval(() => dispatchEvent(new Event('scroll')), 55)
      })
      await page.waitForTimeout(2400)
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.hero')).backdropFilter), 'none')
      await page.evaluate(() => clearInterval(glassPulse))
      await page.waitForTimeout(1300)
      if (await page.evaluate(() => glassTransitions.includes('performance'))) break
    }
    assert.ok(await page.evaluate(() => glassTransitions.includes('performance')), 'exercise the adaptive performance tier')
    await page.evaluate(() => {window.glassSlow = false})
    await active()
    assert.equal(await page.evaluate(() => document.body.dataset.graphics), 'balanced')

    // Explicit preference updates still disable/restore the real filters.
    const toggle = page.getByRole('switch')
    await toggle.focus()
    await page.keyboard.press('Space')
    assert.equal(await toggle.getAttribute('aria-checked'), 'false')
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.hero')).backdropFilter), 'none')
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dock')).backdropFilter), 'none')
    await page.keyboard.press('Space')
    await active()
    assert.equal(await toggle.getAttribute('aria-checked'), 'true')

    await page.reload({waitUntil: 'domcontentloaded'})
    await active()
    assert.equal(await toggle.getAttribute('aria-checked'), 'true')
    assert.deepEqual(await page.evaluate(() => glassViolations), [])
    assert.deepEqual(errors, [])
    console.log(`PASS: ${viewport.width}x${viewport.height} actual SVG filters, adaptive recovery, switch, persistence and CSP`)
    await context.close()
  }
} finally {
  await browser.close()
}
