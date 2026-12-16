import { assets, dishes, favorites, two, type Link } from '../content'
import { action, el, icon } from '../controls'

function relatedItem(link: Link) {
  const button = action(link.to, link.text, 'section-more')
  button.append(icon('arrow-right'))
  return button
}

// Every view uses the same stable dish IDs, independent of the order on the page.
export function eatsIndex(source?: string) {
  const groups = favorites.groups.filter(group => group.section === source)
  const menu = document.createDocumentFragment()
  for (const group of groups) {
    if (group.intro) menu.append(el('p', group.intro, 'menu-intro'))
  }
  const grid = el('ul', '', 'eats-group')
  const items = groups.flatMap(group => group.items)
  for (const dish of items) {
    const entry = el('li')
    const button = action('dish-' + dish.id, '', 'menu-item')
    const photo = el('img')
    photo.src = assets.images[dish.image]
    photo.alt = ''
    photo.loading = 'lazy'
    const caption = el('span', '', 'menu-caption')
    caption.append(el('span', dish.name), el('strong', dish.dish))
    button.append(photo, caption, icon('arrow-up-right'))
    entry.append(button)
    if (source && items.length === 1) {
      grid.classList.add('menu-feature')
      const story = el('div', '', 'menu-copy')
      story.append(el('p', dish.note, 'menu-lead'), el('p', dish.detail))
      if (dish.action) story.append(relatedItem(dish.action))
      entry.append(story)
    }
    grid.append(entry)
  }
  menu.append(grid)
  return menu
}

export function menuList() {
  const index = el('div', '', 'menu-list')
  for (const group of favorites.groups) {
    const section = el('section')
    if (group.section) section.dataset.menu = group.section
    section.append(el('h2', group.name))
    if (group.intro) section.append(el('p', group.intro))
    for (const item of group.items) {
      const button = action('dish-' + item.id, '')
      button.append(el('strong', item.name), el('span', item.dish), icon('arrow-right'))
      section.append(button)
    }
    index.append(section)
  }
  return index
}

export function dishDetail(id: string) {
  const index = id === 'surprise'
    ? Math.floor(Math.random() * dishes.length)
    : dishes.findIndex((dish) => 'dish-' + dish.id === id)
  if (index < 0) return
  const dish = dishes[index]
  const heading = el('h1', dish.dish)
  heading.id = 'article-title'
  const photo = el('img', '', 'dish-photo')
  photo.src = assets.images[dish.image]
  photo.alt = ''
  const nav = el('nav', '', 'dish-nav')
  nav.ariaLabel = 'Browse dishes'
  const previous = action('dish-' + dishes[(index + dishes.length - 1) % dishes.length].id, 'Previous')
  previous.prepend(icon('arrow-right'))
  const next = action('dish-' + dishes[(index + 1) % dishes.length].id, 'Next dish')
  next.append(icon('arrow-right'))
  nav.append(previous, el('span', two(index + 1) + ' / ' + two(dishes.length)), next)
  const nodes: HTMLElement[] = [heading, photo, el('p', dish.note, 'lead'), el('p', dish.detail)]
  if (dish.action) nodes.push(relatedItem(dish.action))
  nodes.push(nav)
  return {
    title: 'Eats / ' + dish.name,
    nodes,
  }
}
