import { assets, type Chapter } from '../content'
import { byId, el, icon } from '../controls'
import type { Hit } from '../spread'

// When the lettering on a paper card would be too small, keep the pop-up
// illustration in WebGL and flow the same interactive targets underneath it.
export const compact = matchMedia('(max-width: 950px) and (min-height: 510px) and (max-aspect-ratio: 5/4)')

export function setCompactCopy(chapter: Chapter) {
  byId('stage').classList.toggle('compact', compact.matches)
  const title = byId('spread-title')
  const lead = byId('spread-lead')
  title.replaceChildren()
  lead.textContent = ''
  if (!compact.matches) return
  for (const line of chapter.heading.split('\n')) title.append(el('span', line))
  if (chapter.id !== 'home') lead.textContent = chapter.lead || chapter.description
  byId('targets').style.setProperty('--tile-count', String(chapter.tiles.length))
}

export function labelButton(button: HTMLElement, hit: Hit) {
  button.ariaLabel = hit.label
  button.dataset.to = hit.to
  button.replaceChildren()
  if (!compact.matches) return
  button.removeAttribute('style')
  if (hit.image) {
    const image = el('img')
    image.alt = ''
    image.src = assets.images[hit.image]
    button.append(image, el('span', hit.label))
  } else {
    button.append(el('span', hit.label), icon('arrow-right'))
  }
}
