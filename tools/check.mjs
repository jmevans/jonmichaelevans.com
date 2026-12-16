import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch, url } from './browser.mjs'
const browser = await launch(),
  errors = []
const site = JSON.parse(readFileSync('content/site.json'))
const work = JSON.parse(readFileSync('content/editorial.json')).chapters.work
const projects = work.sections
  .filter((section) => section.kind === 'projects')
  .flatMap((section) => section.items)
async function setup(options = {}, fragment = '', disable = false) {
  const p = await browser.newPage({ offline: true, viewport: { width: 1152, height: 648 }, ...options })
  p.setDefaultTimeout(60000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Unexpected network request')
  })
  if (disable)
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args)
      }
    })
  await p.goto(url + fragment)
  await p.waitForSelector('#loading', { state: 'hidden' })
  assert.equal(await p.locator('body').evaluate((el) => el.classList.contains('no-3d')), disable)
  return p
}
async function at(p, id) {
  await p.waitForFunction(
    (id) =>
      document.querySelector('#navigation [aria-current]')?.dataset.to === id &&
      document.querySelector('#stage').getAttribute('aria-busy') === 'false' &&
      document.title.includes(' · '),
    id,
  )
  assert.equal(await p.locator('#navigation [aria-current]').count(), 1)
  assert.equal(await p.locator('#footer-chapters [aria-current]').getAttribute('data-to'), id)
  assert.equal(await p.locator('#companion').getAttribute('data-chapter'), id)
  assert.ok(await p.locator('#chapter-title').isVisible())
  assert.ok(await p.locator('#site-footer').isVisible())
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
}
async function drag(p, x1, x2, via) {
  const area = await p.locator('#stage').boundingBox()
  const x = (v) => area.x + area.width * v,
    y = area.y + area.height * 0.53
  await p.mouse.move(x(x1), y)
  await p.mouse.down()
  if (via) await p.mouse.move(x(via), y, { steps: 3 })
  await p.mouse.move(x(x2), y, { steps: 4 })
  await p.mouse.up()
}
async function article(p, sel, expected) {
  await p.locator(sel).click()
  await p.waitForSelector('dialog[open]')
  assert.match(await p.locator('article h1').innerText(), expected)
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog', { state: 'hidden' })
}
try {
  const p = await setup()
  await at(p, 'home')
  assert.ok(await p.evaluate(() => Math.abs(document.querySelector('#stage').getBoundingClientRect().bottom - innerHeight) < 2))
  assert.ok(await p.locator('#to-chapter').isVisible())
  assert.equal(await p.locator('#targets button').count(), 6)
  await p.locator('#orbit').click()
  assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'), 'true')
  const initialMode = await p.locator('html').getAttribute('data-theme')
  const otherMode = initialMode === 'dark' ? 'light' : 'dark'
  await p.locator('#theme-switch').click()
  assert.equal(await p.locator('html').getAttribute('data-theme'), otherMode)
  assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'), 'true')
  await drag(p, 0.71, 0.28)
  await at(p, 'home')
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('ArrowLeft')
  await at(p, 'home')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'), 'false')
  console.log('Orbit mode, drag, keyboard pan and reset passed')
  await article(p, '#targets [data-to="about"]', /person behind the work/i)
  assert.equal(await p.locator('html').getAttribute('data-theme'), otherMode)
  await p.locator('#theme-switch').click()
  assert.equal(await p.locator('html').getAttribute('data-theme'), initialMode)
  await article(p, '#companion .actions [data-to="about"]', /person behind the work/i)
  console.log('Opening, live targets and About reader passed')
  await p.locator('#back-top').click()
  await p.waitForFunction(() => scrollY === 0)
  await drag(p, 0.84, 0.27)
  await at(p, 'work')
  await drag(p, 0.22, 0.28, 0.72)
  await at(p, 'work')
  await drag(p, 0.18, 0.63)
  await at(p, 'home')
  console.log('Forward, cancelled and reverse drags passed')
  await p.locator('#next').click()
  await at(p, 'work')
  await p.goBack()
  await at(p, 'home')
  await p.goForward()
  await at(p, 'work')
  await p.locator('#prev').click()
  await at(p, 'home')
  await p.locator('#targets [data-to="travel"]').click()
  await at(p, 'travel')
  const gallery = p.locator('#targets button')
  const labels = () => gallery.evaluateAll((buttons) => buttons.map((button) => button.ariaLabel))
  const places = await p.locator('.travel-region li').allTextContents()
  const first = await labels()
  assert.deepEqual(first, places.slice(0, first.length))
  await p.mouse.move(0, 0)
  await p.waitForFunction(
    (label) => document.querySelector('#targets button')?.ariaLabel !== label,
    first[0],
  )
  assert.deepEqual(await labels(), places.slice(first.length, first.length * 2))
  await gallery.first().click()
  assert.equal(await p.evaluate(() => document.activeElement.id), 'companion')
  await p.locator('#back-top').click()
  await p.waitForFunction(() => scrollY === 0)
  await p.locator('#navigation [data-to="home"]').click()
  await at(p, 'home')
  await p.locator('#replay').click()
  await p.waitForSelector('#stage[aria-busy="true"]')
  await p.keyboard.press('Escape')
  await at(p, 'home')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  for (const [id, detail, title] of [
    ['work', 'modulim', /Modulim/i],
    ['contact', 'resume', /Jon Michael Evans/i],
  ]) {
    await p.locator('#dots [data-to="' + id + '"]').click()
    await at(p, id)
    await p.locator('#theme-switch').click()
    await at(p, id)
    await article(p, '#targets [data-to="' + detail + '"]', title)
  }
  for (const [id, expected] of [['travel', /Portugal/], ['eats', /Cambodian/]]) {
    await p.locator('#dots [data-to="' + id + '"]').click()
    await at(p, id)
    await p.locator('#read').click()
    assert.match(await p.locator('dialog article').innerText(), expected)
    await p.keyboard.press('Escape')
  }
  const menu = JSON.parse(readFileSync('content/eats.json')).groups.flatMap((g) => g.items)
  const dishes = p.locator('#targets .tile')
  const visible = await dishes.count()
  const targets = () => dishes.evaluateAll((items) => items.map((el) => [el.ariaLabel, el.dataset.to]))
  const subset = (offset) => menu.slice(offset, offset + visible).map((d) => [d.name, 'dish-' + d.id])
  assert.deepEqual(await targets(), subset(0))
  await p.mouse.move(0, 0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.waitForFunction(
    (name) => document.querySelector('#targets .tile').ariaLabel !== name,
    menu[0].name,
  )
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert.deepEqual(await targets(), subset(visible))
  await dishes.first().click()
  assert.equal(await p.locator('#article-title').textContent(), menu[visible].dish)
  await p.keyboard.press('Escape')
  await p.locator('#targets [data-to="surprise"]').click()
  const surprise = await p.locator('#article-title').textContent()
  assert.ok(menu.some(({ dish }) => dish === surprise))
  await p.keyboard.press('Escape')
  await p.locator('#targets [data-to="eats"]').click()
  assert.ok(await p.locator('.chapter-section:focus').count())
  const entries = p.locator('.menu-item')
  assert.equal(await entries.count(), menu.length)
  const images = await entries.evaluateAll((buttons) => buttons.map((b) => b.querySelector('img').src.slice(0, 150)))
  assert.equal(new Set(images).size, menu.length)
  await entries.first().click()
  for (const [i, dish] of menu.entries()) {
    assert.equal(await p.locator('#article-title').textContent(), dish.dish)
    assert.equal(await p.locator('.dish-photo').evaluate((img) => img.src.slice(0, 150)), images[i])
    await p.locator('.dish-nav button').last().click()
  }
  assert.equal(await p.locator('#article-title').textContent(), menu[0].dish)
  await p.locator('.dish-nav button').first().click()
  assert.equal(await p.locator('#article-title').textContent(), menu.at(-1).dish)
  await p.keyboard.press('Escape')
  await p.locator('#back-top').click()
  console.log('Eats rotation, menu, random pick and dish navigation passed')
  await p.locator('#dots [data-to="learnings"]').click()
  await at(p, 'learnings')
  assert.deepEqual(await p.locator('#targets button').evaluateAll((buttons) => buttons.map((button) => button.ariaLabel)), ['Artificial Intelligence', 'Books', 'Videos'])
  await p.locator('#targets button').first().click()
  assert.equal(await p.evaluate(() => document.activeElement.id), 'companion')
  assert.equal(await p.locator('.insight-card').count(), 3)
  await article(p, '.note-row[data-to="note-1"]', /Modernizing/i)
  await p.locator('#dots [data-to="activities"]').click()
  await at(p, 'activities')
  await article(p, '#targets [data-to="activity-running"]', /Running/i)
  console.log('History, skip control, all chapters, modal articles and reduced motion passed')
  await p.locator('#footer-chapters [data-to="home"]').click()
  await at(p, 'home')
  await p.locator('#to-chapter').click()
  assert.equal(await p.evaluate(() => document.activeElement.id), 'companion')
  assert.ok(
    await p.evaluate(
      () =>
        Math.abs(
          document.querySelector('#companion').getBoundingClientRect().top -
            document.querySelector('#masthead').offsetHeight,
        ) < 2,
    ),
  )
  await article(p, '.project-row[data-to="registry"]', /California Immunization Registry/i)
  assert.equal(await p.locator('.insight-card').count(), 3)
  await p.locator('.feature-link[data-to="travel"]').click()
  await at(p, 'travel')
  assert.equal(await p.locator('.travel-region li').count(), 41)
  await p.locator('#navigation [data-to="home"]').click()
  await at(p, 'home')
  await p.locator('.section-more[data-to="work"]').click()
  await at(p, 'work')
  assert.deepEqual(
    await p.locator('.project-row').evaluateAll((rows) => rows.map((row) => row.dataset.to)),
    projects,
  )
  await article(p, '#companion .actions [data-to="alphanuity"]', /Alphanuity/i)
  assert.equal(await p.locator('.insight-card').count(), 3)
  assert.ok(await p.evaluate(() => scrollY > 0))
  await p.locator('#back-top').click()
  await p.locator('#targets [data-to="work"]').click()
  assert.ok(await p.locator('.chapter-section:focus .project-row').count())
  await p.locator('.project-row[data-to="rpr"]').click()
  assert.match(await p.locator('#article-title').textContent(), /showing/i)
  await article(p, 'dialog [data-to="listings"]', /address/i)
  await p.goBack()
  await at(p, 'home')
  await article(p, '#site-footer [data-to="privacy"]', /Privacy/i)
  await article(p, '#site-footer [data-to="accessibility"]', /Accessibility/i)
  await article(p, '#site-footer [data-to="resume"]', /Jon Michael Evans/i)
  assert.match(
    await p.locator('#site-footer a[target="_blank"]').getAttribute('href'),
    /^https:\/\/www\.linkedin\.com\/in\//,
  )
  await p.locator('#back-top').click()
  assert.equal(await p.evaluate(() => window.scrollY), 0)
  assert.equal(await p.evaluate(() => document.activeElement.id), 'name')
  console.log('Desktop content links, history, footer, reading and back to top passed')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#orbit').click()
  await p.locator('#orbit').click()
  await p.locator('#navigation [data-to="home"]').click()
  await at(p, 'home')
  await article(p, '#companion [data-to="about"]', /person behind the work/i)
  await p.locator('#read').click()
  assert.match(await p.locator('dialog article').textContent(), /Builder/i)
  await p.keyboard.press('Escape')
  await p.close()
  console.log('Mobile layout and text reader passed')
  const fallback = await setup({ viewport: { width: 320, height: 620 } }, '#work', true)
  await at(fallback, 'work')
  await fallback.locator('#read').click()
  await fallback.locator('dialog .photos [data-to="work"]').click()
  assert.ok(await fallback.locator('.chapter-section:focus .project-row').count())
  for (const id of projects) {
    const project = site.pages.find((entry) => entry.id === id)
    await fallback.locator(`.project-row[data-to="${id}"]`).click()
    assert.equal(await fallback.locator('#article-title').textContent(), project.heading)
    assert.ok(await fallback.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), id)
    await fallback.keyboard.press('Escape')
  }
  await fallback.locator('#footer-chapters [data-to="learnings"]').click()
  await at(fallback, 'learnings')
  const notes = site.pages.find((p) => p.id === 'learnings').notes
  assert.equal(await fallback.locator('.note-row').count(), notes.length)
  await article(fallback, '.note-row[data-to="note-1"]', /Modernizing/i)
  await fallback.locator('#navigation [data-to="activities"]').click()
  await at(fallback, 'activities')
  assert.equal(await fallback.locator('.activity-card').count(), 3)
  await article(fallback, '.activity-card[data-to="activity-strength"]', /Strength training/i)
  await fallback.locator('#navigation [data-to="eats"]').click()
  await at(fallback, 'eats')
  assert.equal(await fallback.locator('.eats-group li').count(), 13)
  await article(fallback, '.menu-item[data-to="dish-cambodian"]', /fish amok/i)
  await fallback.goto(url + '#ideas')
  await at(fallback, 'learnings')
  assert.deepEqual(errors, [])
  console.log('Direct URL, WebGL fallback and offline checks passed')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
