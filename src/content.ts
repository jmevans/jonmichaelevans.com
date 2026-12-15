import copy from '../content/editorial.json'
import site from '../content/site.json'
import book from '../content/book.json'
import travel from '../content/travel.json'
import eats from '../content/eats.json'
import activityData from '../content/activities.json'

export type Link = { to: string; text: string }
export type Tile = { label: string; to: string; image: string; icon: string }
export type Block = { type: string; text?: string; image?: string; alt?: string }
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
  notes?: { title: string; text: string; badge: string }[]
}
export const pages = Object.fromEntries(
  site.pages.filter((p) => p.visibility !== 'draft').map((p) => [p.id, p]),
) as Record<string, Page>
type Rotation = { visible: number; intervalMs: number; icon: string }
const overrides: Record<string, { photo?: string; cards?: string[][]; rotation?: Rotation }> =
  book.chapters
export const dishes = eats.groups.flatMap(group => group.items)
const galleries: Record<string, { name: string; image: string; to?: string }[]> = {
  travel: travel.regions.flatMap((region) => region.places),
  eats: dishes.map(({ name, image, id }) => ({ name, image, to: 'dish-' + id })),
}
export const chapters = book.order.map((id) => {
  const p = pages[id],
    custom = overrides[id]
  const rotation = custom?.rotation
  const deck =
    rotation &&
    galleries[id].map(({ name, image, to }) => ({
      label: name,
      image,
      icon: rotation.icon,
      to: to ?? id,
    }))
  return {
    ...p,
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
  kind: 'projects' | 'notes' | 'story' | 'features' | 'travel' | 'eats' | 'insights' | 'activities'
  title: string
  items?: string[]
  cards?: { title: string; text: string }[]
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
export const destinations = {
  intro: travel.intro,
  regions: travel.regions.map(({ name, places }) => ({
    name,
    places: places.map((place) => place.name),
  })),
}
export const favorites = eats
export const activities = activityData
export const { profile, name, series } = site
export const { motion } = book
export const indexFor = (id: string) =>
  chapters.findIndex((p) => p.id === id || p.aliases?.includes(id))
export const two = (n: number) => String(n).padStart(2, '0')
export type Lettering = { width: number; shapes: [number, number][][][] }
declare const BOOK_ASSETS: {
  images: Record<string, string>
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
