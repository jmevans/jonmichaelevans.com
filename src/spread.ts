import * as T from 'three'
import type { BookPalette } from './theme/BookPalette'
import { assets, chapters, type Tile, type Link } from './content'
import {
  mount,
  ink,
  themedInk,
  sheet,
  quad,
  block,
  shade,
  gild,
  lettering,
  type Corner,
} from './paper'
import {
  fade,
  grain,
  paper,
  tilePrint,
  paintTile,
  actionPrint,
  bioPrint,
} from './prints'
import { hinge, score } from './landscape'
import { smooth } from './motion'
import { scenery } from './hero/scenery'

export type Hit = {
  key: string
  label: string
  to: string
  root: T.Group
  bounds: [number, number, number, number]
  lift: number
  kind: 'tile' | 'action'
  image?: string
  update?: (tile: Tile) => void
}
type Fold = (t: number) => void
const bronze = new T.MeshLambertMaterial({ color: '#9c774d', side: T.DoubleSide })
const charcoal = new T.MeshLambertMaterial({ color: '#262224', side: T.DoubleSide })
const trim = new T.MeshLambertMaterial({ color: '#f3c98f', side: T.DoubleSide })

function card(parent: T.Group, t: Tile, i: number, n: number, folds: Fold[], offset: number) {
  const mid = i - (n - 1) * 0.5
  const w = n === 4 ? 1.69 : 1.965,
    h = 1.365,
    u = 0.37
  const x = mid * (w + 0.245) - u * 0.5 + offset
  const base = score(parent, x, 2.48 - Math.abs(mid) * 0.035, w * 0.93)
  // The middle mount bridges the dip at the spine.
  if (Math.abs(x) < 0.3) base.position.y = 0.579
  base.rotation.y = -mid * 0.038
  const g = mount(base),
    pivot = mount(g)
  const half = w / 2
  const points = (pad: number, z: number): Corner[] => [
    [-half + pad, pad, z],
    [half - pad, pad, z],
    [half + u - pad, h - pad, z],
    [-half + u + pad, h - pad, z],
  ]
  const face = (coords: Corner[], map: T.Texture | T.Material | string) =>
    quad(pivot, coords[0], coords[1], coords[2], coords[3], map)
  const edge = points(0, 0),
    back = points(0, -0.055)
  face(edge, '#ffe299')
  face(back, '#865939')
  const print = tilePrint(t)
  face(points(0.019, 0.003), print)
  // The last image fades off the new print. Reuse the two canvases on each turn.
  function previousPrint() {
    const map = paper(print.image.width, print.image.height, () => {})
    const surface = ink(map, { transparent: true, depthWrite: false })
    const overlay = face(points(0.019, 0.006), surface)
    const context = (map.image as HTMLCanvasElement).getContext('2d')!
    let start = 0
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    folds.push(() => {
      if (!overlay.visible) return
      surface.opacity = reduced.matches ? 0 : 1 - smooth(0, 360, performance.now() - start)
      overlay.visible = surface.opacity > 0
    })
    return () => {
      context.drawImage(print.image, 0, 0)
      map.needsUpdate = true
      overlay.visible = true
      surface.opacity = 1
      start = performance.now()
    }
  }
  let dissolve: (() => void) | undefined
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    quad(pivot, edge[j], edge[k], back[k], back[j], j % 2 === 0 ? trim : bronze)
  }
  const brace = mount(base)
  const a: Corner = [-half - 0.21, 0, -0.036],
    b: Corner = [-half + 0.28, 0, -0.935],
    c: Corner = [-half + 0.15, 0.52, -0.16],
    d: Corner = [-half + 0.016, 0, 0.009]
  quad(brace, a, b, c, c, bronze)
  quad(brace, a, d, c, c, charcoal)
  gild(brace, a, c, 0.005)
  gild(brace, b, c, 0.005)
  gild(brace, d, c, 0.004)
  const contact = shade(base, 0, 0.002, -0.207, w * 1.55, 0.77, 0.99)
  contact.rotation.x = -Math.PI * 0.5
  pivot.children[0].castShadow = true
  const hit: Hit = {
    key: 'tile' + i,
    label: t.label.replace(/\n/g, ' '),
    to: t.to,
    root: pivot,
    bounds: [-half + 0.11, 0.035, half + u - 0.13, h],
    lift: 0,
    kind: 'tile',
    image: t.image,
    update(tile) {
      dissolve ??= previousPrint()
      dissolve()
      const c = (print.image as HTMLCanvasElement).getContext('2d')!
      paintTile(c, c.canvas.width, c.canvas.height, tile)
      print.needsUpdate = true
      hit.label = tile.label.replace(/\n/g, ' ')
      hit.to = tile.to
      hit.image = tile.image
    },
  }
  folds.push((rise) => {
    const t = smooth(0.507 + i * 0.044, 0.87 + i * 0.042, rise)
    base.visible = t > 0
    pivot.rotation.x = Math.PI / 2 - (Math.PI / 2 + 0.192) * t + hit.lift * 0.126
    g.position.y = 0.025 + 0.091 * hit.lift - 0.21 * (1 - smooth(0, 0.24, t))
    g.position.z = 0.054 * hit.lift
    brace.scale.y = Math.max(0.001, t)
    brace.scale.z = Math.max(0.001, t)
  })
  return hit
}

function action(
  palette: BookPalette,
  parent: T.Group,
  link: Link,
  i: number,
  x: number,
  y: number,
) {
  const g = mount(parent, x, y, 0.23)
  const w = 1.823,
    h = 0.412
  block(
    g,
    0,
    0,
    -0.055,
    w - 0.013,
    h - 0.01,
    0.115,
    themedInk(palette, ({ book }) => (i === 0 ? book.accentEdge : book.typeEdge)),
    0.045,
  )
  sheet(g, 0, 0, 0.007, w, h, ink(actionPrint(palette, link.text, i === 0), { alphaTest: 0.4 }))
  shade(g, 0, -0.107, -0.124, 2, 0.53)
  return {
    key: 'action' + i,
    label: link.text,
    to: link.to,
    root: g,
    bounds: [-w / 2, -h / 2, w / 2, h / 2],
    lift: 0,
    kind: 'action',
  } as Hit
}

// A double-sided paper sign with a raised frame and a pair of folding supports.
function easel(palette: BookPalette, parent: T.Group, y: number, top: number, width: number) {
  const bottom = y - 0.3
  const edge = themedInk(palette, ({ book }) => book.plaque[0])
  const face = themedInk(palette, ({ book }) => book.plaque[1])
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.23)
    block(parent, x, y / 2, -0.096, 0.155, y, 0.08, edge)
    quad(parent, [x, 0, -0.12], [x, 0, -0.85], [x, y, -0.12], [x, y, -0.12], bronze)
  }
  block(parent, 0, (top + bottom) / 2, -0.046, width, top - bottom, 0.106, trim, 0.018)
  block(parent, 0, (top + bottom) / 2, 0.01, width - 0.052, top - bottom - 0.05, 0.034, face)
}

export function createSpread(parent: T.Group, index: number, palette: BookPalette) {
  const p = chapters[index]
  const spread = mount(parent)
  const root = mount(spread)
  const folds: Fold[] = [],
    hits: Hit[] = []
  const { globe, compact, cardOffset } = scenery(spread, p, folds)
  const main = hinge(root, 0, 0.62, 0, 0.29, 0.79, folds, { lean: -0.063, clearance: 0.298 })
  const lines = assets.titles[p.id]
  const home = p.id === 'home'
  const tall = lines.length === 3
  const actionsY = home ? 1.91 : tall ? 1.397 : 1.675
  const panelW = tall ? 4.07 : 4.32
  const bottomLine = home ? 2.518 : tall ? 2.561 : 2.924
  easel(palette, main, actionsY, bottomLine + 0.015, 3.995)
  const backing = themedInk(palette, ({ book }) => book.backing)
  const foil = paper(120, 160, (c, w, h) => {
    c.fillStyle = fade(c, w, 0, 0, h, ['#fadc7d', '#c49945', '#795523', '#d8a645'])
    c.fillRect(0, 0, w, h)
    grain(c)
  })
  const cap = tall ? 0.398 : 0.459
  const maxWidth = home ? 4.60 : tall ? 3.65 : 4.24
  const width = (w: number) => Math.min(maxWidth, w * cap)
  const widest = Math.max(...lines.map(line => width(line.width)))
  lines.forEach((line, i) => {
    const variant = i === lines.length - 1 ? 2 : i === 0 ? 0 : 1
    const y = bottomLine + (lines.length - 1 - i) * (cap + 0.103)
    const row = mount(main, -widest / 2 + 0.13 + i * 0.049, y)
    row.rotation.z = 0.026
    const w = width(line.width)
    const height = Math.min(cap, maxWidth / line.width)
    const top = cap + 0.044
    const low = -0.052
    const left: Corner = [-0.075, low, 0]
    const high: Corner = [0.028, top, 0]
    const right: Corner = [w + 0.058, low, 0]
    const flag: Corner = [-0.445, low, 0]
    const tip: Corner = [-0.35, top, 0]
    quad(row, left, right, [w + 0.156, top, 0], high, backing)
    quad(row, flag, left, high, tip, foil)
    const lower: Corner = [-0.459, low - 0.035, -0.087]
    quad(row, lower, flag, tip, [-0.357, top - 0.035, -0.087], bronze)
    quad(row, flag, lower, [w + 0.043, low - 0.035, -0.087], right, charcoal)
    gild(row, tip, high, 0.006, '#ffde8b')
    gild(row, left, flag, 0.006, '#ecbe60')
    shade(row, w * 0.45, -0.065, -0.123, w + 0.83, 0.5, 0.59)
    const type = lettering(palette, row, line, maxWidth, cap, variant)
    type.position.z = 0.01
    type.scale.y = cap / height
    type.scale.z = 0.65
    folds.push((rise) => {
      const t = smooth(0.036 + i * 0.073, 0.726 + i * 0.082, rise)
      row.rotation.x = -0.306 * (1 - t)
      row.position.z = 0.183 + (0.064 + i * 0.082) * t
    })
  })
  if (!home) {
    const bottom = actionsY + 0.255
    const height = bottomLine - 0.011 - bottom
    const y = bottom + height / 2
    block(main, 0, y, 0.069, panelW, height, 0.099, trim, 0.014)
    block(main, 0, y, 0.12, panelW - 0.052, height - 0.057, 0.035,
      themedInk(palette, ({ book }) => book.paragraph))
    sheet(main, 0, y - 0.027, 0.144, panelW - 0.12, height - 0.159,
      ink(bioPrint(palette, p.lead || p.description), { transparent: true }))
  }
  const links = p.heroActions
  links.forEach((link, i) => {
    const x = (i - (links.length - 1) / 2) * 1.963
    const hit = action(palette, main, link, i, x, actionsY)
    hits.push(hit)
    folds.push(() => {
      hit.root.position.z = 0.168 + 0.124 * hit.lift
      hit.root.position.y = actionsY + 0.028 * hit.lift
    })
  })
  p.tiles.forEach((tile, i) => hits.push(card(root, tile, i, p.tiles.length, folds, cardOffset)))
  const gallery = p.rotation
  const tiles = hits.filter((hit) => hit.kind === 'tile')
  let nextRotation = 0
  let first = 0
  return {
    root: spread,
    hits,
    fold(rise: number, small: boolean) {
      spread.visible = rise > 0.001
      root.visible = !small
      compact(small)
      if (spread.visible) for (const fn of folds) fn(rise)
    },
    tick(elapsed: number, hover: string) {
      if (!gallery) return false
      globe?.spin(Math.min(100, elapsed))
      const now = performance.now()
      if (!nextRotation || hover) nextRotation = now + gallery.intervalMs
      if (now >= nextRotation) {
        nextRotation = now + gallery.intervalMs
        first = (first + tiles.length) % gallery.cards.length
        tiles.forEach((hit, slot) =>
          hit.update?.(gallery.cards[(first + slot) % gallery.cards.length]),
        )
      }
      return true
    },
  }
}
