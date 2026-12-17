import { launch, url } from './browser.mjs'
import assert from 'node:assert/strict'

const browser = await launch()
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
    deviceScaleFactor: 2,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const session = await page.context().newCDPSession(page)
  const finger = async (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }],
    })
  async function stroke(x, y, dx, dy) {
    await finger('touchStart', x, y)
    for (let n = 1; n <= 5; n++) await finger('touchMove', x + (dx * n) / 5, y + (dy * n) / 5)
    await finger('touchEnd')
  }
  page.setDefaultTimeout(65000)
  await page.goto(url + '#home')
  await page.waitForSelector('#loading', { state: 'hidden' })
  const wait = (chapter) =>
    page.waitForFunction(
      (id) =>
        document.querySelector('#navigation [aria-current]')?.dataset.to === id &&
        document.querySelector('#stage').getAttribute('aria-busy') === 'false',
      chapter,
    )
  await wait('home')
  assert.ok(await page.locator('#stage canvas').isVisible())
  assert.ok(await page.locator('#stage.compact #spread-title').isVisible())
  assert.ok(await page.locator('#targets button').evaluateAll(buttons =>
    buttons.length === 5 && buttons.every(button => {
      const rect = button.getBoundingClientRect()
      return rect.height >= 44 && rect.width >= 44 && rect.left >= 0 && rect.right <= innerWidth
    })))
  if (process.env.BOOK_SHOTS)
    await page.screenshot({ path: process.env.BOOK_SHOTS + '/home.png', scale: 'css' })
  const initialMode = await page.locator('html').getAttribute('data-theme')
  await page.locator('#theme-switch').tap()
  assert.notEqual(await page.locator('html').getAttribute('data-theme'), initialMode)
  await page.locator('#orbit').tap()
  assert.equal(await page.locator('#orbit').getAttribute('aria-pressed'), 'true')
  assert.ok(await page.locator('#targets').evaluate(el => el.inert))
  await stroke(96, 192, 178, 57)
  await wait('home')
  await page.locator('#orbit').tap()
  await stroke(334, 203, -222, 0)
  await wait('work')
  await page.locator('#theme-switch').tap()
  assert.equal(await page.locator('html').getAttribute('data-theme'), initialMode)
  await page.locator('#navigation [data-to="home"]').tap()
  await wait('home')
  await page.locator('#companion .actions [data-to="about"]').tap()
  await page.waitForSelector('dialog[open]')
  await page.locator('#close').tap()
  await page.locator('#back-top').click()
  await page.waitForFunction(() => scrollY === 0)
  await stroke(334, 203, -222, 0)
  await wait('work')
  await stroke(52, 208, 219, 0)
  await wait('home')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
  await page.locator('#site-footer [data-to="privacy"]').scrollIntoViewIfNeeded()
  await page.locator('#site-footer [data-to="privacy"]').click()
  await page.waitForSelector('dialog[open]')
  await page.locator('#close').tap()
  await page.locator('#back-top').tap()
  await page.waitForFunction(() => window.scrollY === 0)
  await page.locator('#targets .action[data-to="about"]').tap()
  await page.waitForSelector('dialog[open]')
  await page.locator('#close').tap()
  await page.locator('#targets .tile[data-to="activities"]').tap()
  await wait('activities')
  await page.setViewportSize({ width: 1080, height: 650 })
  await page.waitForSelector('#stage:not(.compact) #targets .tile')
  assert.equal(await page.locator('#targets img').count(), 0)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.waitForSelector('#stage.compact #targets .tile img')
  assert.equal(await page.locator('#targets img').count(), 3)
  assert.ok(await page.locator('#targets .tile').evaluateAll(nodes =>
    nodes.every(el => el.textContent === el.ariaLabel && el.querySelector('img').naturalWidth > 0)))
  await page.locator('#targets .action[data-to="adventure-skate"]').tap()
  await page.waitForSelector('dialog[open]')
  assert.deepEqual(errors, [])
  console.log('Touchscreen emulation passed for orbit, chapter gestures and the article reader')
} finally {
  await browser.close()
}
