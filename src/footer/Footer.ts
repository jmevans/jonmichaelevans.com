import { assets, chapters, name, pages, editorial } from '../content'
import { action, byId, el, icon } from '../controls'

export function mountFooter() {
  const footer = byId('site-footer')
  const config = editorial.footer
  const photo = el('img', '', 'foot-landscape')
  photo.src = assets.images[config.landscape]
  photo.alt = ''

  const grid = el('div', '', 'foot-main measure')
  const intro = el('div', '', 'foot-intro')
  intro.append(action('home', name, 'wordmark'), el('p', config.strapline), action('about', 'About Jon-Michael', 'foot-about'))
  const links = el('nav')
  links.setAttribute('aria-label', 'Footer chapters')
  const nav = el('div', '', 'foot-index')
  nav.id = 'footer-chapters'
  for (const p of chapters) nav.append(action(p.id, p.label))
  links.append(el('h2', 'Explore'), nav)

  const contact = el('div', '', 'foot-links')
  contact.append(el('h2', 'Connect'))
  for (const link of config.links) {
    const item = action(link.to, link.text)
    item.prepend(icon(link.icon))
    if (link.to === 'profile') item.append(icon('arrow-up-right'))
    contact.append(item)
  }
  grid.append(intro, links, contact)

  const base = el('div', '', 'foot-base measure')
  const policy = el('div', '', 'foot-info')
  for (const id of config.information) policy.append(action(id, pages[id].label))
  const top = el('button', 'Back to top')
  top.type = 'button'
  top.id = 'back-top'
  top.append(icon('arrow-up'))
  base.append(el('small', '© ' + new Date().getFullYear() + ' ' + name), policy, top)
  footer.replaceChildren(photo, grid, base)
}
