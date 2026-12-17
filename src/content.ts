import copy from '../content/editorial.json'
import site from '../content/site.json'
import book from '../content/book.json'
import travel from '../content/travel.json'
import eats from '../content/eats.json'
import activityData from '../content/activities.json'

export type Link = { to: string; text: string }
export type Tile = { label: string; to: string; image: string; icon: string }
export type Block = { type: string; text?: string; image?: string; alt?: string; href?: string }
export type Insight = { title: string; text: string; action?: Link }
type Note = { id: string; title: string; text: string; badge: string; blocks?: Block[]; actions?: Link[] }
export type Page = {
  id: string
  title: string
  label: string
  heading: string
  eyebrow: string
  actions: Link[]
  visibility: string
  aliases?: string[]
  lead?: string
  text?: string
  description: string
  parent?: string
  photo?: string
  alt?: string
  tiles?: Tile[]
  blocks?: Block[]
  notes?: Note[]
}
export const pages = Object.fromEntries(
  site.pages.filter((p) => p.visibility !== 'draft').map((p) => [p.id, p]),
) as Record<string, Page>
type Rotation = { visible: number; intervalMs: number; icon: string; start?: string }
type Spread = {
  portrait: string
  subject: string
  photo?: string
  actions?: Link[]
  cards?: string[][]
  rotation?: Rotation
}
const overrides: Record<string, Spread> = book.chapters
type Dish = {
  id: string
  name: string
  dish: string
  image: string
  note: string
  detail: string
  icon?: string
  action?: Link
}
type MenuGroup = { name: string; section?: string; intro?: string; items: Dish[] }
export const favorites: { groups: MenuGroup[] } = eats
export const dishes = favorites.groups.flatMap(group => group.items)
export const destinations = travel
export const postcards = travel.regions.flatMap((region) =>
  region.places.map((place) => ({ ...place, region: region.name, to: 'place-' + place.id })),
)
export const activities = activityData
export const adventures = activities.adventures.map(story => ({ ...story, to: 'adventure-' + story.id }))
const galleries: Record<string, { name: string; image: string; to: string; icon?: string }[]> = {
  travel: postcards,
  eats: dishes.map(({ name, image, id, icon }) => ({ name, image, icon, to: 'dish-' + id })),
  activities: [
    ...adventures.map(({ card, image, to }) => ({ name: card, image, to })),
    ...activities.items.map(({ title, image, icon, id }) => ({ name: title, image, icon, to: 'activity-' + id })),
  ],
}
export const chapters = book.order.map((id) => {
  const p = pages[id],
    custom = overrides[id]
  const rotation = custom?.rotation
  const deck =
    rotation &&
    galleries[id].map(({ name, image, to, icon }) => ({
      label: name,
      image,
      icon: icon ?? rotation.icon,
      to,
    }))
  if (deck && rotation?.start) {
    const offset = deck.findIndex(tile => tile.to === rotation.start)
    if (offset > 0) deck.push(...deck.splice(0, offset))
  }
  return {
    ...p,
    portrait: custom.portrait,
    subject: custom.subject,
    heroActions: custom.actions ?? p.actions,
    photo: custom?.photo || p.photo || 'alpine',
    rotation: rotation && deck ? { cards: deck, intervalMs: rotation.intervalMs } : undefined,
    tiles:
      deck?.slice(0, rotation?.visible) ||
      custom?.cards?.map(([label, to, image, icon]) => ({ label, to, image, icon })) ||
      p.tiles ||
      [],
  }
})
export type Chapter = (typeof chapters)[number]
type Section = {
  kind: 'projects' | 'notes' | 'story' | 'features' | 'travel' | 'eats' | 'insights' | 'activities' | 'adventures'
  title: string
  items?: string[]
  cards?: Insight[]
  source?: string
  more?: Link
}
type Intro = {
  title: string
  accent: string
  photo: string
  lead?: string
  body?: string
  actions?: Link[]
  sections: Section[]
}
type Entry = { icon: string; summary?: string; caption?: string; image?: string }
export const editorial = {
  chapters: copy.chapters as Record<string, Intro>,
  entries: copy.entries as Record<string, Entry>,
  footer: copy.footer,
}
export const { profile, name, author, series } = site
export const { motion } = book
export const indexFor = (id: string) =>
  chapters.findIndex((p) => p.id === id || p.aliases?.includes(id))
export const two = (n: number) => String(n).padStart(2, '0')
export type Lettering = { width: number; shapes: [number, number][][][] }
declare const BOOK_ASSETS: {
  resumePdf: string
  images: Record<string, string>
  covers: Record<string, string>
  icons: Record<string, string[]>
  titles: Record<string, Lettering[]>
}
export const assets = BOOK_ASSETS
export const pictures: Record<string, HTMLImageElement> = {}
export async function loadPrints() {
  await Promise.all([
    document.fonts.load('800 30px Manrope'),
    document.fonts.load('italic 900 60px Inter'),
    ...Object.entries(assets.images).map(async ([key, src]) => {
      const img = new Image()
      img.src = src
      await img.decode()
      pictures[key] = img
    }),
  ])
}
