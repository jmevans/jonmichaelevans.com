import { assets, indexFor, profile } from './content'

export const byId = (id: string) => document.getElementById(id)!

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = className
  return node
}

export function icon(key: string) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', 'symbol')
  for (const d of assets.icons[key]) {
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}

export function action(to: string, label: string, css = '') {
  if (to === 'profile' || indexFor(to) >= 0) {
    const a = el('a', label, css)
    if (to === 'profile') {
      a.href = profile
      a.rel = 'noopener noreferrer'
      a.target = '_blank'
    } else {
      a.href = '#' + to
      a.dataset.to = to
    }
    return a
  }
  const b = el('button', label, css)
  b.type = 'button'
  b.dataset.to = to
  if (!to.startsWith('menu-')) b.setAttribute('aria-haspopup', 'dialog')
  return b
}
