import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch, url } from './browser.mjs'
const browser = await launch(),
  errors = []
const site = JSON.parse(readFileSync('content/site.json'))
const book = JSON.parse(readFileSync('content/book.json'))
const activities = JSON.parse(readFileSync('content/activities.json'))
const books = JSON.parse(readFileSync('content/books.json'))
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
  if (!await p.locator('body').evaluate(el => el.classList.contains('no-3d'))) {
    const entry = book.chapters[id]
    const page = site.pages.find(page => page.id === id)
    const links = entry.actions ?? page.actions
    assert.deepEqual(await p.locator('#targets .action').evaluateAll(nodes =>
      nodes.map(node => ({ text: node.ariaLabel, to: node.dataset.to }))), links)
    assert.equal(await p.locator('#targets .tile').count(), entry.rotation?.visible ?? entry.cards?.length ?? page.tiles.length)
    assert.equal(await p.locator('a[href^="mailto:"]').count(), 0)
  }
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
// Focus pauses rotation. Claim the card in the frame it changes, before
// Playwright waits for pointer stability on a slow software renderer.
async function waitForRotation(p, initial) {
  await p.waitForFunction((name) => {
    const card = document.querySelector('#targets .tile')
    if (!card || card.ariaLabel === name) return false
    card.focus({ preventScroll: true })
    return true
  }, initial)
}
try {
  const p = await setup()
  await at(p, 'home')
  assert.ok(await p.evaluate(() => Math.abs(document.querySelector('#stage').getBoundingClientRect().bottom - innerHeight) < 2))
  assert.ok(await p.locator('#to-chapter').isVisible())
  assert.equal(await p.locator('#targets button').count(), 5)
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
  // Hold the first set still while checking the initial labels, as with Eats.
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.locator('#targets [data-to="travel"]').click()
  await at(p, 'travel')
  const gallery = p.locator('#targets .tile')
  const labels = () => gallery.evaluateAll((buttons) => buttons.map((button) => button.ariaLabel))
  const places = await p.locator('.travel-region li').allTextContents()
  const startPlace = book.chapters.travel.rotation.start
  const position = JSON.parse(readFileSync('content/travel.json')).regions.flatMap(r => r.places)
    .findIndex(place => 'place-' + place.id === startPlace)
  if (position > 0) places.push(...places.splice(0, position))
  const first = await labels()
  assert.deepEqual(first, places.slice(0, first.length))
  await p.mouse.move(0, 0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await waitForRotation(p, first[0])
  assert.deepEqual(await labels(), places.slice(first.length, first.length * 2))
  await gallery.first().click()
  assert.equal(await p.locator('#article-title').textContent(), places[first.length])
  await p.keyboard.press('Escape')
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
    ['contact', 'resume', /Jon-Michael Evans/i],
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
  const rotation = book.chapters.eats.rotation
  const start = rotation.start ? menu.findIndex(d => 'dish-' + d.id === rotation.start) : 0
  assert.ok(start >= 0)
  const cardAt = i => menu[(start + i) % menu.length]
  const dishes = p.locator('#targets .tile')
  const visible = await dishes.count()
  const targets = () => dishes.evaluateAll((items) => items.map((el) => [el.ariaLabel, el.dataset.to]))
  const subset = offset => Array.from({ length: visible }, (_, i) => {
    const d = cardAt(offset + i)
    return [d.name, 'dish-' + d.id]
  })
  assert.deepEqual(await targets(), subset(0))
  await p.mouse.move(0, 0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await waitForRotation(p, cardAt(0).name)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert.deepEqual(await targets(), subset(visible))
  await dishes.first().click()
  assert.equal(await p.locator('#article-title').textContent(), cardAt(visible).dish)
  await p.keyboard.press('Escape')
  await p.locator('#targets [data-to="menu-dessert"]').click()
  assert.ok(await p.locator('#companion [data-menu="dessert"]:focus').count())
  await p.locator('#companion .section-more[data-to="surprise"]').click()
  const surprise = await p.locator('#article-title').textContent()
  assert.ok(menu.some(({ dish }) => dish === surprise))
  await p.keyboard.press('Escape')
  await p.locator('#back-top').click()
  await p.locator('#targets [data-to="eats"]').click()
  assert.ok(await p.locator('.chapter-section:focus').count())
  const entries = p.locator('.menu-item')
  assert.equal(await entries.count(), menu.length)
  const images = await entries.evaluateAll((buttons) => buttons.map((b) => b.querySelector('img').src.slice(0, 150)))
  assert.equal(new Set(images).size, menu.length)
  await entries.first().click()
  for (const [i, dish] of menu.entries()) {
    assert.equal(await p.locator('#article-title').textContent(), dish.dish)
    assert.deepEqual(await p.locator('dialog article p').allTextContents(), [dish.note, dish.detail])
    assert.equal(await p.locator('.dish-photo').evaluate((img) => img.src.slice(0, 150)), images[i])
    await p.locator('.dish-nav button').last().click()
  }
  assert.equal(await p.locator('#article-title').textContent(), menu[0].dish)
  await p.locator('.dish-nav button').first().click()
  assert.equal(await p.locator('#article-title').textContent(), menu.at(-1).dish)
  await p.keyboard.press('Escape')
  await article(p, '#companion [data-to="food-truck"]', /Great Balls on Tires/i)
  await p.locator('#back-top').click()
  console.log('Eats rotation, menu, random pick and dish navigation passed')
  await p.locator('#dots [data-to="learnings"]').click()
  await at(p, 'learnings')
  assert.deepEqual(await p.locator('#targets .tile').evaluateAll((buttons) => buttons.map((button) => button.ariaLabel)), ['Artificial Intelligence', 'Books', 'Videos'])
  for (const [id, title, hosts] of [
    ['ai-lab', /give an AI the menu/i, []],
    ['bookshelf', /my bookshelf/i, ['abseil.io', 'sre.google']],
    ['watchlist', /two talks/i, ['www.infoq.com', 'www.youtube.com']],
  ]) {
    await p.locator('#targets .tile[data-to="' + id + '"]').click()
    assert.match(await p.locator('#article-title').textContent(), title)
    if (id === 'bookshelf') {
      const finished = books.filter(book => book.rating)
      assert.equal(await p.locator('.book-list li:visible').count(), finished.length)
      assert.equal(await p.locator('.book-list .book-cover').count(), books.length)
      assert.ok(await p.locator('.book-list .book-cover').first().evaluate(async (img) => (img.scrollIntoView(), img.loading === 'lazy' && (await img.decode(), img.naturalWidth > 10))))
      const search = p.getByRole('searchbox')
      await search.fill("can't hurt me")
      await p.locator('.book-list summary:visible').press('Enter')
      const open = p.locator('.book-list details[open]')
      assert.match(await open.innerText(), /motivation/i)
      await search.fill('coelho')
      await p.locator('.book-list summary:visible').click()
      const match = p.locator('.book-list li:visible')
      assert.match(await match.innerText(), /Santiago/)
      assert.equal(await match.locator('a[rel="noopener noreferrer"][target="_blank"]').getAttribute('href'), books.find(b => b.title === 'The Alchemist').source)
      await p.getByRole('button', { name: 'Clear filters' }).click()
      await p.getByLabel('My rating', { exact: true }).selectOption('3.5')
      assert.match(await match.innerText(), /3\.5 \/ 5/)
      await p.getByRole('button', { name: /^To read/ }).click()
      assert.equal(await match.count(), books.length - finished.length)
      assert.equal(await match.locator('summary, .book-rating').count(), 0)
      await search.fill('Stephen Hawking')
      assert.match(await match.innerText(), /A Brief History of Time/)
      await p.getByLabel('Genre', { exact: true }).selectOption('Business')
      assert.equal(await p.locator('.shelf-results [role="status"]').innerText(), 'No matching books')
      await p.locator('dialog [data-to="engineering-chapters"]').click()
      assert.match(await p.locator('#article-title').textContent(), /two chapters/i)
    }
    const links = p.locator('dialog .resource-link[target="_blank"][rel="noopener noreferrer"]')
    assert.deepEqual(await links.evaluateAll((items) => items.map((a) => a.hostname)), hosts)
    await p.keyboard.press('Escape')
    await article(p, '.insight-card [data-to="' + id + '"]', title)
  }
  assert.equal(await p.locator('.insight-card').count(), 3)
  const booksCard = p.locator('.insight-card:has([data-to="bookshelf"])')
  assert.ok((await booksCard.locator('.insight-cover').count()) >= 3)
  assert.match(await booksCard.locator('.insight-stat').innerText(), /\d+ read · \d+ to read/)
  assert.match(await p.locator('.insight-card:has([data-to="watchlist"]) .insight-stat').innerText(), /\d+ talks/)
  assert.ok(await booksCard.locator('.insight-cover').first().evaluate(async (img) => (img.scrollIntoView(), img.loading === 'lazy' && (await img.decode(), img.naturalWidth > 10))))
  await p.locator('#read').click()
  assert.equal(await p.locator('.reader-notes button').count(), site.pages.find(p => p.id === 'learnings').notes.length)
  await p.locator('.reader-notes [data-to="note-modernizing"]').click()
  assert.match(await p.locator('#article-title').textContent(), /Modernizing/i)
  await p.locator('dialog [data-to="mobile"]').click()
  assert.match(await p.locator('#article-title').textContent(), /Flutter/)
  await p.keyboard.press('Escape')
  for (const note of await p.locator('.note-row').all()) {
    const title = await note.locator('strong').textContent()
    await note.click()
    assert.equal(await p.locator('#article-title').textContent(), title)
    const entry = site.pages.find(page => page.id === 'learnings').notes.find(x => x.title === title)
    const paragraphs = entry.blocks.filter(block => block.type === 'text').map(block => block.text.replaceAll('**', ''))
    assert.deepEqual(await p.locator('dialog article p').allTextContents(), [entry.text, ...paragraphs])
    await p.keyboard.press('Escape')
  }
  await p.locator('#dots [data-to="activities"]').click()
  await at(p, 'activities')
  await article(p, '#targets [data-to="adventure-freefall"]', /18,000 feet/i)
  await article(p, '.activity-card[data-to="activity-running"]', /Running/i)
  await article(p, '#companion [data-to="health"]', /seven days/i)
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
  await p.locator('#companion .travel-region button').first().click()
  const cards = JSON.parse(readFileSync('content/travel.json')).regions.flatMap((r) => r.places)
  for (const place of cards) {
    assert.equal(await p.locator('#article-title').textContent(), place.name)
    assert.equal(await p.locator('.postcard p').textContent(), place.caption)
    assert.ok(await p.locator('.postcard img').evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth > 0
    }))
    await p.locator('.postcard-nav button').last().click()
  }
  assert.equal(await p.locator('#article-title').textContent(), cards[0].name)
  await p.locator('.postcard-nav button').first().click()
  assert.equal(await p.locator('#article-title').textContent(), cards.at(-1).name)
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.locator('#article-title').textContent(), cards[0].name)
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.locator('#article-title').textContent(), cards.at(-1).name)
  await p.keyboard.press('Escape')
  await p.locator('#companion [data-to="place-vietnam"]').click()
  await article(p, '.postcard [data-to="vietnam-team"]', /people behind a pin/i)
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
  await p.locator('#site-footer [data-to="resume"]').click()
  assert.match(await p.locator('#article-title').textContent(), /Jon-Michael Evans/i)
  const resume = JSON.parse(readFileSync('content/resume.json'))
  assert.deepEqual(await p.locator('.resume-content h2').allTextContents(), resume.sections.map(s => s.title))
  await p.locator('.resume-tools select').selectOption('credentials')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'resume-credentials')
  assert.match(await p.locator('dialog article').innerText(), /Certified ScrumMaster/)
  const [pdf] = await Promise.all([
    p.waitForEvent('download'),
    p.locator('.resume-download').click(),
  ])
  assert.equal(pdf.suggestedFilename(), 'Jon-Michael-Evans-Portfolio.pdf')
  assert.ok(readFileSync(await pdf.path()).equals(readFileSync('assets/resume.pdf')))
  assert.deepEqual(await p.locator('.portfolio-links [data-to]').evaluateAll(nodes => nodes.map(n => n.dataset.to)),
    resume.sections.flatMap(s => s.links.map(link => link.to)))
  const related = p.locator('.portfolio-links [data-to="registry"]')
  await related.evaluate(el => el.scrollIntoView({ block: 'center' }))
  const offset = await p.locator('dialog').evaluate(el => el.scrollTop)
  await related.click()
  assert.match(await p.locator('#article-title').textContent(), /California Immunization Registry/)
  await p.locator('.portfolio-back').click()
  assert.equal(await p.locator('dialog').evaluate(el => el.scrollTop), offset)
  assert.ok(await related.evaluate(el => document.activeElement === el))
  await p.keyboard.press('Escape')
  console.log('Career portfolio navigation, story return and offline PDF download passed')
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
  await fallback.getByRole('dialog').getByRole('link', { name: 'All Projects' }).click()
  assert.ok(await fallback.locator('.chapter-section:focus .project-row').count())
  for (const id of projects) {
    const project = site.pages.find((entry) => entry.id === id)
    await fallback.locator(`.project-row[data-to="${id}"]`).click()
    assert.equal(await fallback.locator('#article-title').textContent(), project.heading)
    assert.ok(await fallback.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), id)
    await fallback.keyboard.press('Escape')
  }
  await fallback.locator('#companion [data-to="resume"]').click()
  await fallback.locator('.resume-tools select').selectOption('healthcare')
  assert.ok(await fallback.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth))
  assert.ok(await fallback.evaluate(() =>
    document.querySelector('#resume-healthcare').getBoundingClientRect().top >=
    document.querySelector('.resume-tools').getBoundingClientRect().bottom))
  await fallback.locator('.resume-tools select').selectOption('overview')
  assert.equal(await fallback.locator('dialog').evaluate(el => el.scrollTop), 0)
  await fallback.keyboard.press('Escape')
  await fallback.locator('#footer-chapters [data-to="learnings"]').click()
  await at(fallback, 'learnings')
  assert.equal(await fallback.locator('.note-row').count(), site.pages.find(p => p.id === 'learnings').notes.length)
  await fallback.locator('#read').click()
  await fallback.locator('dialog .actions [data-to="bookshelf"]').click()
  await fallback.getByRole('searchbox').fill('Griffith')
  await fallback.locator('.book-list summary:visible').click()
  assert.match(await fallback.locator('.book-list details[open]').innerText(), /Mark Douglas/)
  assert.ok(await fallback.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await fallback.keyboard.press('Escape')
  await article(fallback, '.note-row[data-to="note-modernizing"]', /Modernizing/i)
  await fallback.locator('#navigation [data-to="travel"]').click()
  await at(fallback, 'travel')
  await fallback.locator('#read').click()
  await fallback.locator('dialog [data-to="place-czech-republic"]').click()
  assert.equal(await fallback.locator('#article-title').textContent(), 'Czech Republic')
  assert.ok(await fallback.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
  await fallback.keyboard.press('Escape')
  await fallback.locator('#navigation [data-to="activities"]').click()
  await at(fallback, 'activities')
  const stories = activities.adventures
  assert.deepEqual(await fallback.locator('.adventure-card strong').allTextContents(), stories.map(s => s.title))
  await fallback.locator('#read').click()
  assert.equal(await fallback.locator('.activity-directory ol button').count(), stories.length)
  await fallback.locator('.activity-directory ol button').first().click()
  for (const story of stories) {
    assert.equal(await fallback.locator('#article-title').textContent(), story.title)
    assert.deepEqual(await fallback.locator('.adventure-body p').allTextContents(), story.paragraphs)
    assert.ok(await fallback.locator('.adventure-art img').evaluate(async img => {
      await img.decode()
      return img.naturalWidth > 0
    }))
    assert.ok(await fallback.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await fallback.keyboard.press('ArrowRight')
  }
  assert.equal(await fallback.locator('#article-title').textContent(), stories[0].title)
  await fallback.keyboard.press('ArrowLeft')
  assert.equal(await fallback.locator('#article-title').textContent(), stories.at(-1).title)
  await fallback.getByRole('button', { name: 'All stories' }).click()
  await fallback.locator('.activity-directory [data-to="adventure-dive"]').click()
  await fallback.locator('.adventure-places [data-to="place-fiji"]').click()
  assert.equal(await fallback.locator('#article-title').textContent(), 'Fiji')
  await article(fallback, '.postcard [data-to="adventure-surf"]', /From HB to Fiji/i)
  await article(fallback, '.adventure-card[data-to="adventure-rapids"]', /Tutea Falls/i)
  console.log('Adventure stories, keyboard navigation, illustrations and postcard links passed')
  assert.deepEqual(await fallback.locator('.activity-card strong').allTextContents(), activities.items.map(item => item.title))
  await article(fallback, '.activity-card[data-to="activity-strength"]', /Strength training/i)
  await fallback.locator('#navigation [data-to="eats"]').click()
  await at(fallback, 'eats')
  assert.equal(await fallback.locator('.eats-group li').count(), menu.length)
  await article(fallback, '.menu-item[data-to="dish-cambodian"]', /fish amok/i)
  const coffee = menu.find(dish => dish.id === 'blackeye')
  await fallback.locator('#companion [data-to="menu-coffee"]').click()
  const feature = fallback.locator('#companion [data-menu="coffee"]')
  assert.ok(await feature.evaluate(el => document.activeElement === el))
  assert.deepEqual(await feature.locator('.menu-copy p').allTextContents(), [coffee.note, coffee.detail])
  await feature.locator('[data-to="dish-affogato"]').click()
  assert.equal(await fallback.locator('#article-title').textContent(), 'Affogato al caffè')
  await fallback.locator('dialog [data-to="dish-blackeye"]').click()
  assert.equal(await fallback.locator('#article-title').textContent(), coffee.dish)
  assert.ok(await fallback.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await fallback.keyboard.press('Escape')
  await fallback.locator('#read').click()
  await fallback.locator('dialog [data-to="menu-coffee"]').click()
  assert.ok(await fallback.locator('.menu-list [data-menu="coffee"]:focus').isVisible())
  await fallback.locator('.menu-list [data-to="dish-blackeye"]').click()
  await article(fallback, 'dialog [data-to="dish-affogato"]', /Affogato al caffè/i)
  console.log('Coffee feature, reader and two-way affogato links passed')
  await fallback.locator('#companion [data-to="menu-dessert"]').click()
  const desserts = fallback.locator('#companion [data-menu="dessert"]')
  assert.ok(await desserts.evaluate(el => document.activeElement === el))
  await desserts.locator('[data-to="dish-ice-cream"]').click()
  assert.match(await fallback.locator('dialog article').textContent(), /Coffee Almond Toffee Crunch.*Rum Raisin/)
  await fallback.keyboard.press('ArrowRight')
  assert.equal(await fallback.locator('#article-title').textContent(), 'Durian & avocado')
  await fallback.keyboard.press('ArrowRight')
  await fallback.locator('dialog [data-to="place-italy"]').click()
  assert.equal(await fallback.locator('#article-title').textContent(), 'Italy')
  await article(fallback, '.postcard [data-to="dish-gelato"]', /summer walk in Italy/i)
  await fallback.locator('#read').click()
  await fallback.locator('dialog [data-to="menu-dessert"]').click()
  assert.ok(await fallback.locator('.menu-list [data-menu="dessert"]:focus').isVisible())
  assert.ok(await fallback.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await article(fallback, '.menu-list [data-to="dish-affogato"]', /Affogato al caffè/i)
  console.log('Dessert shortcuts, keyboard navigation and Italy postcard links passed')
  await fallback.goto(url + '#ideas')
  await at(fallback, 'learnings')
  assert.deepEqual(errors, [])
  console.log('Direct URL, WebGL fallback and offline checks passed')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
