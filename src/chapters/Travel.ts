import { adventures, assets, destinations, postcards, two } from '../content'
import { action, el, icon } from '../controls'

export function travelPlaces(inReader = false) {
  const wrap = el('div', '', 'travel-places')
  if (!inReader) {
    wrap.append(el('p', postcards.length + ' places visited outside the United States', 'travel-total'))
    wrap.append(el('p', destinations.intro, 'travel-intro'))
  }
  for (const region of destinations.regions) {
    const group = el('section', '', 'travel-region')
    group.append(el(inReader ? 'h2' : 'h3', region.name))
    const list = el('ul')
    for (const place of region.places) {
      const item = el('li')
      item.append(action('place-' + place.id, place.name))
      list.append(item)
    }
    group.append(list)
    wrap.append(group)
  }
  return wrap
}

export function postcardDetail(id: string) {
  const index = postcards.findIndex((place) => place.to === id)
  if (index < 0) return
  const place = postcards[index]
  const heading = el('h1', place.name)
  heading.id = 'article-title'
  const figure = el('figure', '', 'postcard')
  const picture = el('img')
  picture.src = assets.images[place.image]
  picture.alt = '' // The adjacent caption describes each illustration.
  const caption = el('figcaption')
  caption.append(el('span', 'Illustrated postcard'), el('p', place.caption))
  if (place.action) {
    const link = action(place.action.to, place.action.text)
    link.append(icon('arrow-right'))
    caption.append(link)
  }
  for (const story of adventures) {
    if (!story.places.includes(place.id)) continue
    const link = action(story.to, story.activity)
    link.append(icon('arrow-right'))
    caption.append(link)
  }
  figure.append(picture, caption)
  const nav = el('nav', '', 'postcard-nav')
  nav.ariaLabel = 'Browse postcards'
  const previous = action(postcards[(index + postcards.length - 1) % postcards.length].to, 'Previous')
  const next = action(postcards[(index + 1) % postcards.length].to, 'Next')
  previous.ariaLabel = 'Previous postcard'
  next.ariaLabel = 'Next postcard'
  previous.prepend(icon('arrow-right'))
  next.append(icon('arrow-right'))
  nav.append(previous, el('span', two(index + 1) + ' / ' + two(postcards.length)), next)
  return { title: 'Travel / ' + place.region, nodes: [heading, figure, nav] }
}
