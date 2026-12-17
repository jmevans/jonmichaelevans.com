import books from '../../content/books.json'
import { assets, chapters, editorial, pages, two, type Chapter, type Insight, type Link } from '../content'
import { action, byId, el, icon } from '../controls'
import { eatsIndex } from './Eats'
import { activityCards, adventureCards } from './Activities'
import { travelPlaces } from './Travel'

function intro(p: Chapter) {
  const copy = editorial.chapters[p.id]
  const wrap = el('div', '', 'chapter-intro')
  const content = el('div', '', 'measure')
  const text = el('div', '', 'chapter-copy')
  const heading = el('h1', copy.title + ' ', 'display-title')
  heading.id = 'chapter-title'
  heading.append(el('span', copy.accent))
  text.append(heading)
  const lead = copy.lead || p.lead
  if (lead) text.append(el('p', lead, 'intro-lead'))
  const body = copy.body || p.text
  if (body) text.append(el('p', body, 'intro-body'))
  const links = copy.actions ?? p.actions
  if (links.length) {
    const actions = el('div', '', 'actions')
    for (const link of links) {
      const button = action(link.to, link.text)
      button.append(icon(link.to === 'profile' ? 'arrow-up-right' : 'arrow-right'))
      actions.append(button)
    }
    text.append(actions)
  }
  const art = el('div', '', 'chapter-art')
  const image = el('img')
  image.src = assets.images[copy.photo]
  image.alt = ''
  if (copy.photo.startsWith('portrait-')) image.className = 'portrait'
  art.append(image)
  content.append(text)
  wrap.append(content, art)
  return wrap
}

function sectionShell(title: string, more?: Link) {
  const section = el('section', '', 'chapter-section measure')
  const bar = el('div', '', 'section-heading')
  bar.append(el('h2', title, 'display-title'))
  if (more) {
    const a = action(more.to, more.text, 'section-more')
    a.append(icon('arrow-right'))
    bar.append(a)
  }
  section.append(bar)
  return section
}

function projects(items: string[]) {
  const list = el('ul', '', 'chapter-list')
  for (const id of items) {
    const page = pages[id]
    const { icon: symbol, summary } = editorial.entries[id]
    const item = el('li')
    const link = action(id, '', 'project-row')
    const title = el('span', '', 'entry-name')
    title.append(
      el('span', page.eyebrow.split(' / ').at(-1), 'entry-category'),
      el('strong', page.label),
    )
    link.append(icon(symbol), title, el('span', summary, 'entry-summary'), icon('arrow-up-right'))
    item.append(link)
    list.append(item)
  }
  return list
}

function features(items: string[]) {
  const gallery = el('div', '', 'chapter-features')
  for (const id of items) {
    const { image, icon: symbol, caption } = editorial.entries[id]
    const panel = action(id, '', 'feature-link')
    const img = el('img')
    img.alt = ''
    img.src = assets.images[image!]
    const label = el('span', '', 'feature-label')
    const eyebrow = el('span', caption, 'entry-category')
    eyebrow.prepend(icon(symbol))
    label.append(eyebrow, el('strong', pages[id].label))
    panel.append(img, label, icon('arrow-up-right'))
    gallery.append(panel)
  }
  return gallery
}

function notes(id: string) {
  const list = el('ol', '', 'chapter-list')
  for (const [n, note] of pages[id].notes!.entries()) {
    const item = el('li')
    const button = action('note-' + note.id, '', 'note-row')
    const title = el('span', '', 'entry-name')
    title.append(
      el('span', note.badge + '  /  ' + two(n + 1), 'entry-category'),
      el('strong', note.title),
    )
    button.append(title, icon('arrow-up-right'))
    item.append(button)
    list.append(item)
  }
  return list
}

function story(id: string) {
  const strip = el('div', '', 'chapter-story')
  let part = el('div')
  for (const b of pages[id].blocks!) {
    if (b.type === 'lead') strip.append(el('p', b.text, 'story-lead'))
    if (b.type === 'h2') {
      part = el('div', '', 'story-part')
      part.append(el('h3', b.text))
      strip.append(part)
    }
    if (b.type === 'text') part.append(el('p', b.text))
  }
  return strip
}

const readBooks = books.filter((b) => b.rating)

function insightStat(to?: string) {
  if (to === 'bookshelf') return `${readBooks.length} read · ${books.length - readBooks.length} to read`
  if (to === 'ai-lab' || to === 'watchlist') {
    const steps = pages[to].blocks!.filter((b) => b.type === 'h2').length
    return to === 'watchlist' ? `${steps} talks` : `A ${steps}-step experiment`
  }
}

function bookCovers() {
  const strip = el('div', '', 'insight-covers')
  for (const book of [...readBooks].sort((a, z) => z.rating! - a.rating!).slice(0, 5)) {
    const img = el('img', '', 'insight-cover')
    img.src = assets.covers[book.cover]
    img.alt = ''
    img.loading = 'lazy'
    img.decoding = 'async'
    strip.append(img)
  }
  return strip
}

function insights(cards: Insight[]) {
  const list = el('div', '', 'chapter-insights')
  for (const [index, card] of cards.entries()) {
    const item = el('article', '', 'insight-card')
    item.append(el('span', two(index + 1), 'entry-category'), el('h3', card.title), el('p', card.text))
    const foot = el('div', '', 'insight-foot')
    if (card.action?.to === 'bookshelf') foot.append(bookCovers())
    const stat = insightStat(card.action?.to)
    if (stat) foot.append(el('span', stat, 'insight-stat'))
    if (card.action) {
      const link = action(card.action.to, card.action.text, 'section-more')
      link.append(icon('arrow-right'))
      foot.append(link)
    }
    item.append(foot)
    list.append(item)
  }
  return list
}

export function updateCompanion(index: number) {
  const p = chapters[index]
  const region = byId('companion')
  if (region.dataset.chapter === p.id) return
  region.dataset.chapter = p.id
  const body = document.createDocumentFragment()
  body.append(intro(p))
  for (const spec of editorial.chapters[p.id].sections) {
    const section = sectionShell(spec.title, spec.more)
    switch (spec.kind) {
      case 'projects':
        section.append(projects(spec.items!))
        break
      case 'features':
        section.append(features(spec.items!))
        break
      case 'story':
        section.append(story(spec.source!))
        break
      case 'notes':
        section.append(notes(spec.source!))
        break
      case 'travel':
        section.append(travelPlaces())
        break
      case 'eats':
        if (spec.source) section.dataset.menu = spec.source
        section.append(eatsIndex(spec.source))
        break
      case 'insights':
        section.append(insights(spec.cards!))
        break
      case 'activities':
        section.append(activityCards())
        break
      case 'adventures':
        section.append(adventureCards())
        break
    }
    body.append(section)
  }
  region.replaceChildren(body)
}
