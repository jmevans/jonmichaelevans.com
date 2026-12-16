import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { launch, url } from './browser.mjs'

const site = JSON.parse(readFileSync('content/site.json'))
const root = JSON.parse(readFileSync('firebase.json')).hosting.public
const base = new URL(site.origin)
const image = new URL(site.preview.image, base).href
const browser = await launch()
const errors = []

// Serve the public build under its canonical origin without contacting the live website.
async function publicPage(javaScriptEnabled) {
  const page = await browser.newPage({ offline: true, javaScriptEnabled, reducedMotion: 'reduce' })
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const target = new URL(route.request().url())
    const path = root + (target.pathname === '/' ? '/index.html' : target.pathname)
    if (target.origin === base.origin && existsSync(path)) return route.fulfill({ path })
    errors.push(target.href)
    return route.abort()
  })
  await page.goto(base.href)
  return page
}

try {
  const page = await publicPage(false)
  const content = selector => page.locator('head meta[' + selector + ']').getAttribute('content')
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), base.href)
  assert.equal(await content('name=robots'), 'index, follow, max-image-preview:large')
  assert.equal(await content('property="og:url"'), base.href)
  assert.equal(await content('name="twitter:card"'), 'summary_large_image')
  for (const field of ['title', 'description', 'image', 'image:alt']) {
    const value = await content('property="og:' + field + '"')
    assert.ok(value?.trim())
    assert.equal(await content('name="twitter:' + field + '"'), value)
  }
  assert.equal(await content('property="og:title"'), await page.title())
  assert.equal(await content('property="og:description"'), await content('name=description'))
  assert.equal(await content('property="og:image"'), image)
  assert.equal(await content('property="og:image:alt"'), site.preview.alt)
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  assert.equal(schema.primaryImageOfPage.url, image)
  const cover = page.locator('.static-cover img')
  assert.equal(await cover.getAttribute('alt'), site.preview.alt)
  assert.equal(await cover.evaluate(img => img.src), image)
  await cover.evaluate(img => img.decode())
  const dimensions = await cover.evaluate(img => [img.naturalWidth, img.naturalHeight])
  assert.deepEqual(dimensions, [1200, 630])
  for (const axis of ['width', 'height']) {
    assert.equal(await content('property="og:image:' + axis + '"'), await cover.getAttribute(axis))
    assert.equal(schema.primaryImageOfPage[axis], Number(await cover.getAttribute(axis)))
  }
  const icons = await page.locator('link[rel=icon], link[rel=apple-touch-icon]').evaluateAll(links =>
    Promise.all(links.map(async link => {
      const img = new Image()
      // Playwright skips routing requests ending in /favicon.ico.
      img.src = link.href + '?decode'
      await img.decode()
      return [new URL(link.href).pathname, img.naturalWidth, img.naturalHeight]
    })))
  assert.equal(icons.length, 4)
  assert.ok(icons.every(([, w, h]) => w > 0 && w === h))
  assert.ok(icons.some(([path, w]) => path === '/favicon-96.png' && w === 96))
  assert.ok(icons.some(([path, w]) => path === '/apple-touch-icon.png' && w === 180))
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 740 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  }
  await page.close()
  const live = await publicPage(true)
  await live.waitForSelector('#targets .tile', { timeout: 90000 })
  assert.equal(await live.locator('.static-cover').count(), 0)
  assert.equal(await live.title(), schema.name)
  await live.close()
  const offline = await browser.newPage({ offline: true, javaScriptEnabled: false })
  await offline.goto(url)
  assert.equal(await offline.locator('meta[name=robots]').getAttribute('content'), 'noindex')
  assert.match(await offline.locator('link[rel=icon]').getAttribute('href'), /^data:image\/png;base64,/)
  assert.match(await offline.locator('.static-cover img').getAttribute('src'), /^data:image\/jpeg;base64,/)
  assert.deepEqual(errors, [])
  console.log('Public icons, link previews, no-script cover, 3D book and offline metadata passed')
} finally {
  await browser.close()
}
