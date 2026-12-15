import { activities, assets, chapters, destinations, indexFor, name, pages, type Link, type Page, type Tile } from './content'
import { dishDetail, menuList } from './chapters/Eats'
import { byId, el, action as nextButton } from './controls'
const dialog = document.querySelector('dialog')!
const article = document.querySelector<HTMLElement>('dialog article')!
function text(node: HTMLElement, s: string) {
  for (const [index, part] of s.split('**').entries())
    node.append(index % 2 ? el('strong', part) : document.createTextNode(part))
}
function options(parent: HTMLElement, actions: Link[], cards?: Tile[]) {
  if (actions.length) {
    const links = el('div', '', 'actions')
    actions.forEach((link) => links.append(nextButton(link.to, link.text)))
    parent.append(links)
  }
  if (cards?.length) {
    const photos = el('div', '', 'photos')
    for (const tile of cards) {
      const b = nextButton(tile.to, tile.label),
        img = new Image()
      img.src = assets.images[tile.image]
      img.alt = ''
      b.prepend(img)
      photos.append(b)
    }
    parent.append(photos)
  }
}
function populate(p: Page) {
  byId('section').textContent = p.eyebrow || name
  const heading = el('h1', p.heading.replaceAll('\n', ' '))
  heading.id = 'article-title'
  article.replaceChildren(heading)
  if (p.lead) article.append(el('p', p.lead, 'lead'))
  if (p.text) article.append(el('p', p.text))
  for (const b of p.blocks || []) {
    if (b.type === 'photo' && b.image) {
      const f = el('figure'),
        img = new Image()
      img.src = assets.images[b.image]
      img.alt = b.alt || ''
      f.append(img, el('figcaption', b.text || ''))
      article.append(f)
    } else if (b.type === 'list') {
      const ul = el('ul')
      for (const entry of (b.text || '').split('\n')) {
        const li = el('li')
        text(li, entry)
        ul.append(li)
      }
      article.append(ul)
    } else if (b.type === 'profile') article.append(nextButton('profile', 'LinkedIn ↗'))
    else if (b.type !== 'print' && b.text) {
      const n = el(b.type === 'h2' || b.type === 'h3' ? b.type : 'p', '', b.type)
      text(n, b.text)
      article.append(n)
    }
  }
  if (p.id === 'eats') {
    article.append(menuList())
    return
  }
  if (p.id === 'travel') {
    const index = el('div', '', 'reader-index')
    for (const group of destinations.regions) {
      const section = el('section')
      section.append(el('h2', group.name))
      const list = el('ul')
      for (const item of group.places) list.append(el('li', item))
      section.append(list)
      index.append(section)
    }
    article.append(index)
  }
  options(article, p.actions, indexFor(p.id) >= 0 ? (p as (typeof chapters)[number]).tiles : undefined)
}
export function read(id: string) {
  const i = indexFor(id)
  if (id.startsWith('dish-') || id === 'surprise') {
    const entry = dishDetail(id)
    if (!entry) return
    byId('section').textContent = entry.title
    article.replaceChildren(...entry.nodes)
  } else if (id.startsWith('activity-')) {
    const entry = activities.items.find((item) => `activity-${item.id}` === id)
    if (!entry) return
    populate({
      ...pages.activities,
      id,
      eyebrow: 'Activities / ' + entry.title,
      heading: entry.title,
      lead: entry.short,
      text: entry.body,
      blocks: [],
      actions: [],
    })
  } else if (id.startsWith('note-')) {
    const note = pages.learnings.notes![Number(id.slice(5))]
    if (!note) return
    populate({
      ...pages.learnings,
      id,
      eyebrow: note.badge + ' / Learnings',
      heading: note.title,
      lead: note.text,
    })
  } else if (i >= 0 || Object.hasOwn(pages, id)) populate(i >= 0 ? chapters[i] : pages[id])
  else return
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  byId('close').focus({ preventScroll: true })
}
export const reading = () => dialog.open
export function dismiss() {
  dialog.close()
}
byId('close').onclick = dismiss
dialog.addEventListener('click', (e) => {
  if (
    e.target === dialog &&
    !(
      e.clientX > dialog.getBoundingClientRect().left && e.clientX < dialog.getBoundingClientRect().right
    )
  )
    dismiss()
})
