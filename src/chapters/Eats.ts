import { favorites } from '../content'
import { el } from '../controls'

export function eatsIndex() {
  const wrap = el('div', '', 'eats-index')
  wrap.append(el('p', favorites.intro, 'eats-intro'))
  for (const group of favorites.groups) {
    const section = el('section', '', 'eats-group')
    section.append(el('h3', group.name))
    const list = el('ul')
    for (const item of group.items) list.append(el('li', item))
    section.append(list)
    wrap.append(section)
  }
  return wrap
}
