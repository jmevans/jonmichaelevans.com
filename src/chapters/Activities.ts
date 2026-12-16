import { activities, adventures, assets, pages, postcards, two } from '../content'
import { action, el, icon } from '../controls'

export function activityCards() {
  const grid = el('div', '', 'activity-grid')
  grid.append(el('p', activities.intro, 'activity-intro'))
  for (const entry of activities.items) {
    const card = action(`activity-${entry.id}`, '', 'activity-card')
    const photo = artwork(entry.image)
    const copy = el('span', '', 'activity-copy')
    copy.append(icon(entry.icon), el('strong', entry.title), el('span', entry.short))
    card.append(photo, copy, icon('arrow-up-right'))
    grid.append(card)
  }
  return grid
}

function artwork(key: string) {
  const image = el('img')
  image.src = assets.images[key]
  image.alt = ''
  image.loading = 'lazy'
  return image
}

export function adventureCards() {
  const gallery = el('div', '', 'adventure-gallery')
  const list = el('ol', '', 'adventure-list')
  for (const [i, story] of adventures.entries()) {
    const item = el('li')
    const button = action(story.to, '', 'adventure-card')
    const frame = el('span', '', 'adventure-frame')
    frame.append(artwork(story.image))
    const topic = el('span', two(i + 1) + '  /  ' + story.activity, 'adventure-topic')
    const title = el('strong', story.title)
    title.append(icon('arrow-up-right'))
    button.append(frame, topic, title, el('span', story.short, 'adventure-teaser'))
    item.append(button)
    list.append(item)
  }
  gallery.append(list, el('p', 'Stories by Jon-Michael Evans. Adventure illustrations created with AI.', 'art-credit'))
  return gallery
}

export function activityDirectory() {
  const index = el('div', '', 'activity-directory')
  const stories = el('ol', '', 'reader-notes')
  for (const story of adventures) {
    const item = el('li')
    const link = action(story.to, '')
    link.append(el('span', story.activity), el('strong', story.title), icon('arrow-right'))
    item.append(link)
    stories.append(item)
  }
  const week = el('ul', '', 'reader-notes')
  for (const entry of activities.items) {
    const item = el('li')
    item.append(action('activity-' + entry.id, entry.title))
    week.append(item)
  }
  index.append(el('h2', 'Taking on the bucket list'), stories, el('h2', 'My training week'), week)
  const link = action('health', pages.health.heading, 'week-story')
  link.append(icon('arrow-right'))
  index.append(link)
  return index
}

export function adventureDetail(id: string, showIndex: () => void) {
  const index = adventures.findIndex(story => story.to === id)
  if (index < 0) return
  const story = adventures[index]
  const heading = el('h1', story.title)
  heading.id = 'article-title'
  const figure = el('figure', '', 'adventure-art')
  figure.append(artwork(story.image), el('figcaption', 'AI illustration'))
  const body = el('div', '', 'adventure-body')
  for (const [i, paragraph] of story.paragraphs.entries()) {
    body.append(el('p', paragraph, i === 0 ? 'lead' : ''))
  }
  if (story.source) {
    const link = el('a', story.source.text, 'resource-link')
    link.href = story.source.href
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.append(icon('arrow-up-right'), el('span', ' (opens in a new tab)', 'sr'))
    body.append(link)
  }
  if (story.places.length) {
    const places = el('div', '', 'adventure-places')
    places.append(el('span', 'Travel postcards'))
    for (const placeId of story.places) {
      const place = postcards.find(place => place.id === placeId)!
      const link = action(place.to, place.name)
      link.append(icon('arrow-right'))
      places.append(link)
    }
    body.append(places)
  }
  const nav = el('nav', '', 'adventure-nav')
  nav.ariaLabel = 'Browse adventure stories'
  const total = adventures.length
  const previous = action(adventures[(index + total - 1) % total].to, 'Previous')
  previous.prepend(icon('arrow-right'))
  const next = action(adventures[(index + 1) % total].to, 'Next')
  next.append(icon('arrow-right'))
  // Stay inside the reader even when a Travel postcard opened the story.
  const all = el('button', 'All stories')
  all.type = 'button'
  all.onclick = showIndex
  nav.append(previous, all, next)
  return {
    title: 'Activities / ' + two(index + 1) + ' of ' + two(total),
    nodes: [el('div', story.activity, 'adventure-topic'), heading, figure, body, nav],
  }
}
