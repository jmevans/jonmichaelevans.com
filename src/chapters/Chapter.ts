import { assets, chapters, destinations, editorial, pages, two, type Chapter, type Link } from '../content'
import { action, byId, el, icon } from '../controls'
import { eatsIndex } from './Eats'
import { activityCards } from './Activities'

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
    const button = action('note-' + n, '', 'note-row')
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

function travelPlaces() {
  const wrap = el('div', '', 'travel-places')
  const count = destinations.regions.reduce((total, region) => total + region.places.length, 0)
  wrap.append(el('p', `${count} places visited outside the United States`, 'travel-total'))
  wrap.append(el('p', destinations.intro, 'travel-intro'))
  for (const region of destinations.regions) {
    const group = el('section', '', 'travel-region')
    group.append(el('h3', region.name))
    const list = el('ul')
    for (const place of region.places) list.append(el('li', place))
    group.append(list)
    wrap.append(group)
  }
  return wrap
}

function insights(cards: { title: string; text: string }[]) {
  const list = el('div', '', 'chapter-insights')
  for (const [index, card] of cards.entries()) {
    const item = el('article', '', 'insight-card')
    item.append(el('span', two(index + 1), 'entry-category'), el('h3', card.title), el('p', card.text))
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
        section.append(eatsIndex())
        break
      case 'insights':
        section.append(insights(spec.cards!))
        break
      case 'activities':
        section.append(activityCards())
        break
    }
    body.append(section)
  }
  region.replaceChildren(body)
}
