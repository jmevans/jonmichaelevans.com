import fs from 'node:fs'
import { ShapePath } from 'three'
import clip from 'clipper-lib'
import { build } from 'esbuild'
import { create } from 'fontkit'
import woff2 from 'wawoff2'
import { publicAsset, renderPage } from './sharing.mjs'
const read = (path) => fs.readFileSync(path, 'utf8')
const site = JSON.parse(read('content/site.json'))
const themes = JSON.parse(read('content/themes.json'))
const modes = ['dark', 'light']
if (!modes.includes(site.theme)) throw Error('Use dark or light for site.theme')
for (const section of ['ui', 'book']) {
  const keys = Object.keys(themes.dark[section]).sort()
  if (Object.keys(themes.light[section]).sort().join(' ') !== keys.join(' '))
    throw Error('Unmatched ' + section + ' theme keys')
  for (const key of keys) {
    const dark = themes.dark[section][key],
      light = themes.light[section][key]
    if (
      Array.isArray(dark) !== Array.isArray(light) ||
      (Array.isArray(dark) && dark.length !== light.length)
    )
      throw Error('Unmatched theme values in ' + key)
    if (['footer-opacity', 'landscape-filter'].includes(key)) continue
    if (![dark, light].flat().every((value) => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)))
      throw Error('Invalid color at ' + key)
  }
}
const paletteCss = modes
  .map((mode) => {
    const declarations = Object.entries(themes[mode].ui).map(([key, value]) => {
      if (!/^[a-z-]+$/.test(key) || /[<>{};]/.test(value)) throw Error('Invalid palette token ' + key)
      return `--${key}:${value};`
    })
    return `:root[data-theme="${mode}"]{color-scheme:${mode};${declarations.join('')}}`
  })
  .join('\n')
const book = JSON.parse(read('content/book.json'))
const plates = JSON.parse(read('src/hero/plates.json'))
const editorial = JSON.parse(read('content/editorial.json'))
const travel = JSON.parse(read('content/travel.json'))
const eats = JSON.parse(read('content/eats.json'))
const activities = JSON.parse(read('content/activities.json'))
const books = JSON.parse(read('content/books.json'))
const resume = JSON.parse(read('content/resume.json'))
const uri = (file, type) =>
  'data:' + type + ';base64,' + fs.readFileSync('assets/' + file).toString('base64')
const coverKeys = fs.readdirSync('assets/covers').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5))
const images = {},
  icons = {},
  titles = {}
for (const f of fs.readdirSync('assets')) {
  if (f.endsWith('.webp')) images[f.slice(0, -5)] = uri(f, 'image/webp')
  if (f.endsWith('.svg') && f !== 'terrain.svg')
    icons[f.slice(0, -4)] = [...read('assets/' + f).matchAll(/<path d="([^"]+)"/g)].map((m) => m[1])
}
for (const { name, image } of travel.regions.flatMap(region => region.places)) {
  if (!/^travel\/[a-z0-9-]+$/.test(image) || !fs.existsSync('assets/' + image + '.webp'))
    throw Error('Missing destination image for ' + name + ' / ' + image)
  images[image] = uri(image + '.webp', 'image/webp')
}
const dishes = eats.groups.flatMap((group) => group.items)
const courses = eats.groups.filter(group => group.section).map(group => group.section)
const menuSections = editorial.chapters.eats.sections.filter(s => s.kind === 'eats').map(s => s.source)
check(courses.every(id => /^[a-z0-9-]+$/.test(id)) && new Set(courses).size === courses.length, 'menu section ID')
check(menuSections.length === new Set(menuSections).size &&
  menuSections.every(source => eats.groups.some(group => group.section === source)) &&
  eats.groups.every(group => menuSections.includes(group.section)), 'menu sections and groups')
const adventures = activities.adventures
for (const { id, image } of adventures) {
  check(/^activities\/[a-z0-9-]+$/.test(image) && fs.existsSync('assets/' + image + '.webp'), 'adventure image ' + id)
  images[image] = uri(image + '.webp', 'image/webp')
}
check(new Set(dishes.map((item) => item.id)).size === dishes.length, 'duplicate dish ID')
for (const { id, name, image, dish, note, detail, icon } of dishes) {
  check(/^[a-z0-9-]+$/.test(id) && name?.trim() && dish?.trim() && note?.trim() && detail?.trim(), 'dish ' + name)
  if (icon !== undefined) check(icons[icon]?.length, 'dish icon ' + name)
  check(/^food\/[a-z0-9-]+$/.test(image) && fs.existsSync('assets/' + image + '.webp'), 'dish image ' + name)
  images[image] = uri(image + '.webp', 'image/webp')
}
for (const key of ['earth-day', 'earth-detail', 'surf', 'bridge', 'pho', 'brain']) check(images[key], key)
// Shape the display type before bundling. No font parser has to run on the device.
const font = create(
  Buffer.from(await woff2.decompress(fs.readFileSync('assets/inter.woff2'))),
).getVariation({ wght: 900 })
function outline(text) {
  const { glyphs, positions } = font.layout(text.toUpperCase())
  const path = []
  let offset = 0
  glyphs.forEach((glyph, i) => {
    const { xOffset, yOffset, xAdvance } = positions[i]
    for (const { command, args } of glyph.path.commands) {
      const op = ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'closePath'].indexOf(command)
      if (op < 0) throw Error(command)
      if (op === 4) continue
      path.push([
        op,
        ...args.map(
          (n, k) =>
            Math.round(((n + (k % 2 ? yOffset : offset + xOffset)) / font.capHeight) * 10000) / 10000,
        ),
      ])
    }
    offset += xAdvance - font.capHeight * 0.036
  })
  // Remove overlapping font contours and preserve counters before extrusion.
  const outline = new ShapePath()
  for (const [op, ...args] of path)
    outline[['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo'][op]](...args)
  const loops = outline.subPaths.map((p) =>
    p.getPoints(6).map((v) => ({ X: Math.round(v.x * 4096), Y: Math.round(v.y * 4096) })),
  )
  const c = new clip.Clipper(),
    tree = new clip.PolyTree()
  c.AddPaths(loops, clip.PolyType.ptSubject, true)
  c.Execute(clip.ClipType.ctUnion, tree, clip.PolyFillType.pftNonZero, clip.PolyFillType.pftNonZero)
  const pack = (loop) => clip.Clipper.CleanPolygon(loop, 3).map(({ X, Y }) => [X, Y])
  const shapes = clip.JS.PolyTreeToExPolygons(tree).map(({ outer, holes }) => [
    pack(outer),
    ...holes.map(pack),
  ])
  return { shapes, width: offset / font.capHeight }
}
const published = site.pages.filter((p) => p.visibility !== 'draft')
const ids = new Set(published.map((p) => p.id))
const notes = site.pages.find((p) => p.id === 'learnings').notes
const places = travel.regions.flatMap((region) => region.places)
for (const items of [published, notes, places, activities.items, adventures]) {
  check(items.every((item) => /^[a-z0-9-]+$/.test(item.id ?? '')), 'missing or invalid ID')
  check(items.length === new Set(items.map((item) => item.id)).size, 'duplicate ID')
}
const decks = {
  travel: places.map(place => 'place-' + place.id),
  eats: dishes.map(dish => 'dish-' + dish.id),
  activities: [
    ...adventures.map(story => 'adventure-' + story.id),
    ...activities.items.map(item => 'activity-' + item.id),
  ],
}
const valid = new Set([
  ...ids,
  'profile',
  'surprise',
  ...courses.map(id => 'menu-' + id),
  ...notes.map((n) => 'note-' + n.id),
  ...Object.values(decks).flat(),
])
if (new Set(book.order).size !== book.order.length || book.order[0] !== 'home')
  throw Error('Check book order')
if (site.navigation.join(',') !== book.order.join(',')) throw Error('Navigation and book order differ')
for (const id of book.order) {
  const p = site.pages.find((p) => p.id === id)
  if (!ids.has(id)) throw Error('Unknown or draft chapter ' + id)
  const spread = book.chapters[id]
  const cutouts = []
  if (spread?.portrait === 'jon') check(images.jon, id + ' / missing portrait')
  else cutouts.push(spread?.portrait)
  if (spread?.subject !== 'globe' && spread?.subject !== 'surfer') cutouts.push(spread?.subject)
  for (const key of cutouts) {
    const plate = plates[key]
    check(plate && /^hero\/[a-z-]+$/.test(plate.image), id + ' / unknown cutout ' + key)
    const point = xy => Array.isArray(xy) && xy.length === 2 && xy.every(Number.isFinite)
    const polygon = points => Array.isArray(points) && points.length >= 3 && points.every(point)
    check(Number.isFinite(plate.x) && plate.scale > 0 && plate.stripHeight > 0 &&
      point(plate.origin) && polygon(plate.outline) && (plate.holes ?? []).every(polygon) &&
      (plate.wires ?? []).every(pair => pair.length === 2 && pair.every(point)), key + ' / cutout shape')
    images[plate.image] ??= uri(plate.image + '.webp', 'image/webp')
  }
  const actions = spread.actions ?? p.actions
  check(actions.length <= 2 && actions.every(link => link.text?.trim() && valid.has(link.to)), id + ' / hero links')
  const lines = p.heading.split('\n')
  if (lines.length > 3) throw Error('At most 3 heading lines per spread')
  titles[id] = lines.map((s, i) => outline(s + (i === lines.length - 1 ? ' /' : '')))
  if (!images[book.chapters[id]?.photo || p.photo]) throw Error('Unknown portrait in ' + id)
  const rotation = book.chapters[id]?.rotation
  if (rotation) {
    check(Object.hasOwn(decks, id) && icons[rotation.icon]?.length, id + ' / rotation')
    check(decks[id].length >= rotation.visible && (!rotation.start || decks[id].includes(rotation.start)), id + ' / card order')
    check([1, 2, 3, 4].includes(rotation.visible) && Number.isFinite(rotation.intervalMs) && rotation.intervalMs > 0, id + ' / card settings')
    continue
  }
  const cards = book.chapters[id]?.cards || p.tiles.map((t) => [t.label, t.to, t.image, t.icon])
  if (cards.length < 1 || cards.length > 4) throw Error('Use 1–4 cards')
  for (const [, to, image, icon] of cards)
    if (!valid.has(to) || !images[image] || !icons[icon]) throw Error('Check card in ' + id + ' / ' + to)
}
// Fail at build time if an editor has renamed a story, image or action.
function check(condition, context) {
  if (!condition) throw Error('Check editorial content for ' + context)
}
function checkAction(link, context) {
  check(link.text?.trim() && valid.has(link.to), context + ' / ' + link.to)
}
function checkResource(link, context) {
  check(link.text?.trim() && URL.canParse(link.href) && new URL(link.href).protocol === 'https:', context + ' / external link')
}
const bookTitles = new Set()
for (const { title, author, cover, genres, rating, note, summary, source } of books) {
  const key = `${title} / ${author}`
  check(title?.trim() && author?.trim() && !bookTitles.has(key), key)
  bookTitles.add(key)
  check(cover && coverKeys.includes(cover), key + ' / cover')
  check(Array.isArray(genres) && genres.every(name => name.trim()), key + ' / genres')
  if (rating === undefined) {
    check(!note && !summary && !source, key + ' / unread')
    continue
  }
  check(Number.isFinite(rating) && rating >= 1 && rating <= 5, key + ' / rating')
  check(note?.trim() || summary?.trim(), key + ' / missing notes or summary')
  if (summary || source) checkResource({ text: summary, href: source }, key)
}
const usedCovers = new Set(books.map((b) => b.cover))
check(usedCovers.size === coverKeys.length && coverKeys.every((key) => usedCovers.has(key)), 'covers / unused file')
for (const story of adventures) {
  const label = 'adventure / ' + story.id
  check(story.activity?.trim() && story.title?.trim() && story.card?.trim() && story.short?.trim(), label)
  check(story.paragraphs?.length && story.paragraphs.every(p => p.trim()), label + ' / text')
  check(Array.isArray(story.places) && story.places.every(id => decks.travel.includes('place-' + id)), label + ' / postcard')
  if (story.source) checkResource(story.source, label)
}
const sectionIds = new Set(['overview'])
check(resume.headline?.trim() && resume.summary?.trim() && resume.location?.trim() && resume.sections?.length, 'résumé')
for (const section of resume.sections) {
  const label = 'résumé / ' + section.id
  check(/^[a-z][a-z0-9-]*$/.test(section.id) && !sectionIds.has(section.id), label)
  sectionIds.add(section.id)
  check(section.title?.trim() && section.heading?.trim() && section.intro?.trim() && section.stories?.length && section.links?.length, label)
  for (const story of section.stories)
    check(story.title?.trim() && story.paragraphs?.length && story.paragraphs.every(x => x.trim()), label)
  for (const link of section.links) checkAction(link, label)
  if (section.path) check(section.path.length && section.path.every(x => x.trim()), label)
}
check(fs.readFileSync('assets/resume.pdf').subarray(0, 5).toString() === '%PDF-', 'résumé PDF')
for (const entry of [...published, ...notes]) {
  for (const link of entry.actions ?? []) checkAction(link, entry.id)
  for (const block of entry.blocks ?? []) {
    if (block.type === 'photo') check(images[block.image] && block.alt, entry.id + ' / photo')
    if (block.type === 'resource') checkResource(block, entry.id)
  }
}
for (const place of places) {
  check(place.caption?.trim(), place.id + ' / postcard')
  if (place.action) checkAction(place.action, place.id)
}
for (const dish of dishes) {
  if (dish.action) checkAction(dish.action, 'dish / ' + dish.id)
}
for (const id of book.order) {
  const entry = editorial.chapters[id]
  check(entry?.title && entry.accent && images[entry.photo], id)
  const p = site.pages.find((p) => p.id === id)
  for (const link of entry.actions ?? p.actions) check(valid.has(link.to), id + ' / ' + link.to)
  for (const spec of entry.sections) {
    check(spec.title && ['story', 'projects', 'features', 'notes', 'travel', 'eats', 'insights', 'activities', 'adventures'].includes(spec.kind), id)
    if (spec.more) check(valid.has(spec.more.to), spec.title)
    if (spec.kind === 'adventures') {
      check(adventures.length, spec.title)
    } else if (spec.kind === 'activities') {
      check(activities.items?.length && activities.items.every((item) => item.id && item.title && item.short && item.body && images[item.image] && icons[item.icon]?.length), spec.title)
    } else if (spec.kind === 'insights') {
      check(spec.cards?.length && spec.cards.every((card) => card.title?.trim() && card.text?.trim()), spec.title)
      for (const card of spec.cards) if (card.action) checkAction(card.action, spec.title)
    } else if (spec.kind === 'eats') {
      check(eats.groups.length && eats.groups.every((group) => group.name && group.items?.length), spec.title)
      check(dishes.length >= (book.chapters.eats.rotation?.visible ?? 1), 'too few dishes for the rotation')
    } else if (spec.kind === 'travel') {
      check(travel.regions?.length && travel.regions.every((region) => region.name && region.places?.length && region.places.every((place) => place.name?.trim())), spec.title)
      const places = travel.regions.flatMap((region) => region.places.map(place => place.name))
      check(new Set(places).size === places.length, spec.title + ' / duplicate place')
    } else if (spec.kind === 'story' || spec.kind === 'notes') {
      const page = site.pages.find((p) => p.id === spec.source)
      check(
        ids.has(spec.source) &&
          (spec.kind === 'story' ? page.blocks?.length : page.id === 'learnings' && page.notes?.length),
        spec.title,
      )
    } else {
      check(spec.items?.length, spec.title)
      for (const item of spec.items) {
        const detail = editorial.entries[item]
        check(
          ids.has(item) &&
            icons[detail?.icon]?.length &&
            (spec.kind === 'features' ? images[detail.image] && detail.caption : detail.summary),
          item,
        )
      }
    }
  }
}
const footer = editorial.footer
check(images[footer.landscape], 'footer landscape')
for (const link of footer.links)
  check(valid.has(link.to) && icons[link.icon]?.length, 'footer / ' + link.to)
for (const id of footer.information) check(ids.has(id), 'footer / ' + id)
const { outputFiles } = await build({
  entryPoints: ['src/main.ts', 'src/theme/boot.ts'],
  outdir: 'dist',
  format: 'iife',
  target: 'es2022',
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
})
const bundle = (name) =>
  outputFiles.find((file) => file.path.endsWith(name + '.js')).text.replace(/<\/script/gi, '<\\/script')
const notices = fs
  .readdirSync('licenses')
  .map((name) => read('licenses/' + name))
  .join('\n\n')
const template = read('src/index.html')
  .replaceAll('@default-mode', site.theme)
  .replace('@chrome', themes[site.theme].ui.ink)
  .replace('/*BOOT*/', () => bundle('boot'))
  .replace('/*PALETTES*/', () => paletteCss)
  .replace('/*CSS*/', () =>
    ['site', 'theme/ThemeSwitch', 'hero/CompactSpread', 'reader', 'chapters/Chapter', 'chapters/Travel', 'chapters/Eats', 'chapters/Activities', 'chapters/Books', 'chapters/Resume', 'footer/Footer']
      .map((key) => read('src/' + key + '.css'))
      .join('\n'),
  )
  .replace('/*LICENSES*/', () => notices.replaceAll('<', '&lt;'))

// Keep the portable book self-contained and the public HTML small enough for link readers.
// Firebase uploads every file here, including assets left over from previous editions.
fs.rmSync('dist/site', { recursive: true, force: true })
fs.mkdirSync('dist/site', { recursive: true })
for (const hosted of [false, true]) {
  const asset = hosted ? publicAsset : uri
  const html = renderPage(template, site, { hosted, asset })
    .replace('@terrain', asset('terrain.svg', 'image/svg+xml'))
    .replace('@manrope', asset('manrope.woff2', 'font/woff2'))
    .replace('@inter', asset('inter.woff2', 'font/woff2'))
  const media = hosted
    ? Object.fromEntries(Object.keys(images).map(key => [key, asset(key + '.webp')]))
    : images
  const covers = Object.fromEntries(
    coverKeys.map(key => [key, asset('covers/' + key + '.webp', 'image/webp')]),
  )
  const data = { images: media, icons, titles, covers, resumePdf: asset('resume.pdf', 'application/pdf') }
  const js = 'const BOOK_ASSETS=' + JSON.stringify(data) + ';\n' + bundle('main')
  if (hosted) fs.writeFileSync('dist/site/book.js', js)
  const script = hosted ? '<script src="/book.js"></script>' : '<script>' + js + '</script>'
  const path = hosted ? 'dist/site/index.html' : 'dist/index.html'
  const output = html.replace('<!--APP-->', () => script)
  fs.writeFileSync(path, output)
  console.log(`Built ${path} (${(Buffer.byteLength(output) / 1024).toFixed(1)} KiB)`)
}
