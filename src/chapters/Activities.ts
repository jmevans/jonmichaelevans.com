import { activities, assets } from '../content'
import { action, el, icon } from '../controls'

export function activityCards() {
  const grid = el('div', '', 'activity-grid')
  grid.append(el('p', activities.intro, 'activity-intro'))
  for (const entry of activities.items) {
    const card = action(`activity-${entry.id}`, '', 'activity-card')
    const photo = el('img')
    photo.src = assets.images[entry.image]
    photo.alt = ''
    const copy = el('span', '', 'activity-copy')
    copy.append(icon(entry.icon), el('strong', entry.title), el('span', entry.short))
    card.append(photo, copy, icon('arrow-up-right'))
    grid.append(card)
  }
  return grid
}
