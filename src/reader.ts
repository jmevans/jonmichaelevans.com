import { activities, assets, chapters, editorial, indexFor, name, pages, type Link, type Page, type Tile } from './content'
import { bookshelf } from './chapters/Books'
import { dishDetail, menuList } from './chapters/Eats'
import { adventureDetail, activityDirectory } from './chapters/Activities'
import { resumeContent } from './chapters/Resume'
import { postcardDetail, travelPlaces } from './chapters/Travel'
import { byId, el, icon, action as nextButton } from './controls'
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
  if (p.id === 'resume') {
    article.append(resumeContent(heading))
    return
  }
  if (p.lead) article.append(el('p', p.lead, 'lead'))
  if (p.id === 'bookshelf') {
    article.append(bookshelf())
    return
  }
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
    } else if (b.type === 'resource' && b.href) {
      const a = el('a', b.text, 'resource-link')
      a.href = b.href
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.append(icon('arrow-up-right'), el('span', ' (opens in a new tab)', 'sr'))
      article.append(a)
    } else if (b.type === 'profile') article.append(nextButton('profile', 'LinkedIn ↗'))
    else if (b.type !== 'print' && b.text) {
      const n = el(b.type === 'h2' || b.type === 'h3' ? b.type : 'p', '', b.type)
      text(n, b.text)
      article.append(n)
    }
  }
  if (p.id === 'eats') {
    const { actions = [], sections } = editorial.chapters.eats
    options(article, [...actions, ...sections.flatMap(s => s.more ? [s.more] : [])])
    article.append(menuList())
    return
  }
  if (p.id === 'travel') {
    options(article, p.actions)
    article.append(travelPlaces(true))
    return
  }
  if (p.id === 'activities') {
    article.append(activityDirectory())
    return
  }
  const chapter = chapters[indexFor(p.id)]
  const links = [...p.actions]
  for (const link of chapter?.heroActions ?? []) {
    if (!links.some(existing => existing.to === link.to)) links.push(link)
  }
  options(article, links, chapter?.tiles)
  if (p.id === 'learnings' && p.notes) {
    article.append(el('h2', 'From my notebook'))
    const list = el('ul', '', 'reader-notes')
    for (const note of p.notes) {
      const item = el('li')
      item.append(nextButton('note-' + note.id, note.title))
      list.append(item)
    }
    article.append(list)
  }
}
let portfolioOrigin: { offset: number; item: string } | undefined
export function read(id: string) {
  const i = indexFor(id)
  if (!dialog.open || id === 'resume') portfolioOrigin = undefined
  else if (article.querySelector('.resume-content')) portfolioOrigin = { offset: dialog.scrollTop, item: id }
  const detail = id.startsWith('place-') ? postcardDetail(id)
    : id.startsWith('adventure-') ? adventureDetail(id, () => read('activities'))
    : id.startsWith('dish-') || id === 'surprise' ? dishDetail(id)
    : undefined
  if (detail) {
    byId('section').textContent = detail.title
    article.replaceChildren(...detail.nodes)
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
      blocks: entry.detail ? [{ type: 'text', text: entry.detail }] : [],
      actions: [],
    })
  } else if (id.startsWith('note-')) {
    const note = pages.learnings.notes?.find((item) => 'note-' + item.id === id)
    if (!note) return
    populate({
      ...pages.learnings,
      id,
      eyebrow: note.badge + ' / Learnings',
      heading: note.title,
      lead: note.text,
      blocks: note.blocks,
      actions: note.actions ?? [],
    })
  } else if (i >= 0 || Object.hasOwn(pages, id)) populate(i >= 0 ? chapters[i] : pages[id])
  else return
  if (portfolioOrigin) {
    const { offset, item } = portfolioOrigin
    const back = el('button', '← Back to portfolio', 'portfolio-back')
    back.type = 'button'
    back.onclick = () => {
      read('resume')
      dialog.scrollTop = offset
      const origin = article.querySelector<HTMLElement>(`.portfolio-links [data-to="${CSS.escape(item)}"]`)
      origin?.focus({ preventScroll: true })
    }
    article.prepend(back)
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  byId('close').focus({ preventScroll: true })
}
export const reading = () => dialog.open
export function dismiss() {
  dialog.close()
}
byId('close').onclick = dismiss
dialog.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
  const side = e.key === 'ArrowLeft' ? 'first' : e.key === 'ArrowRight' ? 'last' : null
  if (!side) return
  const button = article.querySelector<HTMLButtonElement>(`:is(.postcard-nav, .adventure-nav, .dish-nav) button:${side}-child`)
  if (button) {
    e.preventDefault()
    button.click()
  }
})
dialog.addEventListener('click', (e) => {
  if (
    e.target === dialog &&
    !(
      e.clientX > dialog.getBoundingClientRect().left && e.clientX < dialog.getBoundingClientRect().right
    )
  )
    dismiss()
})
