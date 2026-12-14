import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch, url } from './browser.mjs'

const start = JSON.parse(readFileSync('content/site.json', 'utf8')).theme
const themes = JSON.parse(readFileSync('content/themes.json', 'utf8'))
const alternate = start === 'dark' ? 'light' : 'dark'
const browser = await launch()
const failures = []

async function session(blockStorage = false) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    colorScheme: alternate,
    viewport: { width: 1280, height: 780 },
  })
  context.on('page', (page) => {
    page.on('pageerror', (error) => failures.push(error.message))
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) failures.push(request.url())
    })
  })
  // The full Three.js scene is covered by check.mjs and touch.mjs.
  await context.addInitScript((block) => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
    if (block)
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage disabled', 'SecurityError')
        },
      })
  }, blockStorage)
  return context
}

async function assertTheme(page, mode) {
  const colors = themes[mode].ui
  const current = await page.evaluate(() => {
    const color = (selector, prop) => getComputedStyle(document.querySelector(selector))[prop]
    return {
      mode: document.documentElement.dataset.theme,
      switch: document.querySelector('#theme-switch').getAttribute('aria-checked'),
      meta: document.querySelector('meta[name="theme-color"]').content,
      scheme: color('html', 'colorScheme'),
      grounds: ['html', '#masthead', '#companion', '#site-footer'].map((s) =>
        color(s, 'backgroundColor'),
      ),
      copy: color('#companion .intro-lead', 'color'),
      reader: color('dialog', 'backgroundColor'),
      link: color('#footer-chapters [aria-current]', 'color'),
      overflow: document.documentElement.scrollWidth > innerWidth,
    }
  })
  const rgb = (hex) =>
    'rgb(' +
    hex
      .slice(1)
      .match(/../g)
      .map((byte) => parseInt(byte, 16))
      .join(', ') +
    ')'
  assert.deepEqual(current, {
    mode,
    switch: String(mode === 'light'),
    meta: colors.ink,
    scheme: mode,
    grounds: Array(4).fill(rgb(colors.ink)),
    copy: rgb(colors.text),
    reader: rgb(colors.surface),
    link: rgb(colors['footer-accent']),
    overflow: false,
  })
}

try {
  const context = await session()
  let p = await context.newPage()
  await p.goto(url + '#work')
  await assertTheme(p, start)
  await p.locator('#theme-switch').focus()
  await p.keyboard.press('Space')
  await assertTheme(p, alternate)
  await p.reload()
  await assertTheme(p, alternate)
  assert.equal(await p.locator('#companion').getAttribute('data-chapter'), 'work')
  await p.close()
  p = await context.newPage()
  await p.goto(url + '#about')
  await assertTheme(p, alternate)
  const chapters = await p
    .locator('#navigation a')
    .evaluateAll((links) => links.map((a) => a.dataset.to))
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 810 })
    for (const mode of [alternate, start]) {
      if ((await p.locator('html').getAttribute('data-theme')) !== mode)
        await p.locator('#theme-switch').click()
      for (const id of chapters) {
        await p.locator('#navigation [data-to="' + id + '"]').click()
        await assertTheme(p, mode)
        assert.equal(await p.locator('#companion').getAttribute('data-chapter'), id)
        await p.locator('#read').click()
        assert.ok(await p.locator('dialog[open]').isVisible())
        await p.keyboard.press('Escape')
      }
    }
  }
  await p.locator('#footer-chapters [data-to="home"]').click()
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const pos = await p.evaluate(() => window.scrollY)
  // The sticky switch must preserve the current reading position for pointer and keyboard input.
  const sw = await p.locator('#theme-switch').boundingBox()
  await p.mouse.click(sw.x + sw.width / 2, sw.y + sw.height / 2)
  await assertTheme(p, alternate)
  assert.equal(await p.evaluate(() => window.scrollY), pos)
  await p.keyboard.press('Space')
  await assertTheme(p, start)
  assert.equal(await p.evaluate(() => window.scrollY), pos)
  await p.locator('#theme-switch').click()
  await assertTheme(p, alternate)
  assert.equal(await p.evaluate(() => window.scrollY), pos)
  await context.close()
  console.log(
    'Both modes passed for every chapter, header, reader and footer. Keyboard, scroll, reload and reopening passed.',
  )
  const blocked = await session(true)
  const q = await blocked.newPage()
  await q.goto(url)
  await assertTheme(q, start)
  await q.locator('#theme-switch').click()
  await q.locator('#navigation [data-to="contact"]').click()
  await assertTheme(q, alternate)
  await q.reload()
  await assertTheme(q, start)
  await blocked.close()
  assert.deepEqual(failures, [])
  console.log('Theme switching and navigation work when browser storage and WebGL are disabled.')
} finally {
  await browser.close()
}
