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
  cutoutPortrait,
  cyclist,
  lettering,
  type Corner,
} from './paper'
import {
  fade,
  grain,
  leather,
  paper,
  themedPaper,
  printPhoto,
  tilePrint,
  paintTile,
  actionPrint,
  bioPrint,
} from './prints'
import { hinge, score } from './landscape'
import { smooth } from './motion'
import { createGlobe } from './globe'
import { createSurfCutout } from './surf'
import { createCutout, hasCutout } from './cutouts'

export type Hit = {
  key: string
  label: string
  to: string
  root: T.Group
  bounds: [number, number, number, number]
  lift: number
  kind: 'tile' | 'action'
  update?: (tile: Tile) => void
}
type Fold = (t: number) => void
const bronze = new T.MeshLambertMaterial({ color: '#9c774d', side: T.DoubleSide })
const charcoal = new T.MeshLambertMaterial({ color: '#262224', side: T.DoubleSide })
const trim = new T.MeshLambertMaterial({ color: '#f3c98f', side: T.DoubleSide })

function card(parent: T.Group, t: Tile, i: number, n: number, folds: Fold[]) {
  const mid = i - (n - 1) * 0.5
  const w = n === 4 ? 1.736 : 1.897,
    h = 1.505,
    u = 0.384
  const x =
    mid * (w + 0.157) +
    (n === 4 ? Math.sign(mid) * 0.19 : 0) -
    u * 0.5 -
    (n === 2 ? 1.22 : n === 3 ? 0.61 : 0)
  const base = score(parent, x, 2.32 - Math.abs(mid) * 0.146, w * 0.93)
  base.rotation.y = -mid * 0.118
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
  face(edge, '#ffe3b9')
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
    update(tile) {
      dissolve ??= previousPrint()
      dissolve()
      const c = (print.image as HTMLCanvasElement).getContext('2d')!
      paintTile(c, c.canvas.width, c.canvas.height, tile)
      print.needsUpdate = true
      hit.label = tile.label.replace(/\n/g, ' ')
      hit.to = tile.to
    },
  }
  folds.push((rise) => {
    const t = smooth(0.507 + i * 0.044, 0.87 + i * 0.042, rise)
    base.visible = t > 0
    pivot.rotation.x = Math.PI / 2 - (Math.PI / 2 + 0.245) * t + hit.lift * 0.126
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
  const w = 1.769,
    h = 0.424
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
function easel(palette: BookPalette, parent: T.Group, w: number, h: number) {
  const a = w / 2
  const wood = leather(512, 512)
  const surface = themedPaper(palette, 768, 400, (c, w, h, { book }) => {
    c.fillStyle = fade(c, 0, 0, w, h, book.plaque)
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#b6905b'
    c.lineWidth = 2
    for (let m = 0; m < 3; m++) c.strokeRect(5 + 5 * m, 5 + 5 * m, w - 10 - 10 * m, h - 10 - 10 * m)
    grain(c, 13)
  })
  const gap = 1.17
  quad(parent, [-a + 0.118, gap, 0], [a - 0.118, gap, 0], [a, h, 0], [-a, h, 0], surface)
  for (const side of [-1, 1]) {
    const x = side * (a - 0.187)
    quad(
      parent,
      [x - 0.107, 0, 0.011],
      [x + 0.107, 0, 0.011],
      [x + 0.134, gap, 0.011],
      [x - 0.134, gap, 0.011],
      surface,
    )
    const top: Corner = [x, 1.45, -0.079],
      back: Corner = [x, 0, -0.69],
      base: Corner = [x, 0, -0.047]
    quad(parent, base, back, top, top, bronze)
  }
  quad(
    parent,
    [-a + 0.118, gap, 0],
    [-a, h, 0],
    [-a - 0.25, h, -0.23],
    [-a + 0.118, gap, -0.2],
    wood,
  )
  quad(parent, [a - 0.118, gap, 0], [a, h, 0], [a + 0.25, h, -0.23], [a - 0.118, gap, -0.2], wood)
  gild(parent, [a, h, 0.012], [-a, h, 0.012], 0.014)
}
export function createSpread(parent: T.Group, index: number, palette: BookPalette) {
  const p = chapters[index],
    home = p.id === 'home',
    about = p.id === 'about'
  const root = mount(parent)
  const folds: Fold[] = [],
    hits: Hit[] = []
  const main = hinge(
    root,
    home ? 0.182 : -1.38,
    home ? 0.167 : -0.065,
    home ? 0 : 0.041,
    0.243,
    0.758,
    folds,
    { lean: -0.086 },
  )
  const focus = hinge(
    root,
    home ? -3.521 : 3.29,
    home ? 0.866 : 0.676,
    home ? 0.187 : -0.193,
    0.322,
    0.817,
    folds,
    { lean: -0.076 },
  )
  const art = mount(focus)
  art.scale.setScalar(home ? 0.884 : 0.901)
  const globe = p.id === 'travel' ? createGlobe(art) : undefined
  if (home || about) cutoutPortrait(art, about)
  else if (globe) folds.push(globe.fold)
  else if (p.id === 'activities') createSurfCutout(art)
  else if (hasCutout(p.photo)) folds.push(createCutout(art, p.photo))
  else {
    const photo = paper(840, 1080, (c, w, h) => {
      printPhoto(c, p.photo, 0, 0, w, h, p.id === 'contact' ? 0 : 0.5)
      c.fillStyle = fade(c, 0, h * 0.63, 0, h, ['#05090c00', '#05080aee'])
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffe6be'
      c.lineWidth = 6
      c.strokeRect(3, 3, w - 6, h - 6)
    })
    block(art, 0, 2.21, 0, 3.28, 4.42, 0.095, bronze)
    sheet(art, 0, 2.21, 0.051, 3.287, 4.42, photo)
  }
  for (const side of globe ? [] : [-1, 1]) {
    const x = side * 0.81
    const support = mount(focus, x, 0, -0.082)
    // Keep the brace below the open space between the book and the brain.
    const height = p.id === 'learnings' ? 0.65 : 1.32
    const edge: Corner = [0, 0, -0.832],
      bottom: Corner = [0, 0, 0],
      high: Corner = [0, height, 0]
    quad(support, bottom, edge, high, high, bronze)
    quad(support, edge, [0.134, 0, -0.832], [0.134, height, 0], high, '#7d5436')
    gild(support, high, edge, 0.009)
    folds.push((r) => {
      const t = smooth(0.553, 0.831, r)
      support.scale.z = Math.max(0.002, t)
      support.visible = t > 0.002
    })
  }
  if (home) {
    const rider = hinge(root, 3.759, 0.414, -0.254, 0.367, 0.851, folds, { lean: -0.035 })
    const biker = mount(rider, 0, 0.331, 0)
    biker.scale.setScalar(0.971)
    cyclist(biker)
    const mountainFoot = mount(rider, -0.626, 0.092, -0.089)
    quad(
      mountainFoot,
      [-1.02, 0, 0.07],
      [1.2, 0, 0.075],
      [1.71, 0.65, -0.2],
      [-1.02, 0.244, -0.067],
      bronze,
    )
  }
  for (const [x, z, w] of home
    ? [
        [-3.52, 0.866, 2.485],
        [3.47, 0.414, 2.22],
        [-1.626, 0.177, 0.336],
        [1.991, 0.177, 0.336],
      ]
    : [
        [3.29, 0.676, 2.66],
        [-1.38, -0.065, 4.36],
      ]) {
    const base = score(root, x, z, w)
    base.rotation.y = -x * 0.051
    folds.push((value) => {
      base.visible = value > 0.173
    })
  }
  const lines = assets.titles[p.id]
  const startX = home ? -2.254 : -2.884
  const y = home ? 3.38 : 3.607
  const step = home ? 0.515 : 0.496
  const hasButtons = home || about || p.id === 'eats'
  const actionsY = home ? 1.755 : p.id === 'eats' ? 1.53 : 1.605
  const size = home ? 4.627 : 5.085
  const offset = home ? 0 : -0.287
  easel(
    palette,
    mount(main, home ? 0 : -0.354, 0.018, -0.083),
    home ? 3.992 : 4.826,
    home ? 3.001 : 3.269,
  )
  const letteringGroup = mount(main, 0, 0, 0)
  const backing = themedInk(palette, ({ book }) => book.backing)
  lines.forEach((line, i) => {
    const shadeIndex = i === lines.length - 1 ? 2 : i === 0 ? 0 : 1
    const row = mount(letteringGroup, startX, y - i * step, 0)
    const capH = home ? 0.405 : 0.416
    const rowWidth = Math.min(size, line.width * capH)
    const depth = 0.36
    quad(
      row,
      [-0.013, -0.073, 0.057],
      [rowWidth + 0.093, -0.073, 0.057],
      [rowWidth + 0.136, capH + 0.026, 0.057],
      [0.042, capH + 0.026, 0.057],
      backing,
    )
    quad(
      row,
      [-0.013, -0.073, 0.057],
      [0.042, capH + 0.026, 0.057],
      [-0.338, capH - 0.064, -depth],
      [-0.416, -0.173, -depth],
      bronze,
    )
    quad(
      row,
      [-0.013, -0.073, 0.057],
      [rowWidth + 0.093, -0.073, 0.057],
      [rowWidth - 0.29, -0.173, -depth],
      [-0.416, -0.173, -depth],
      charcoal,
    )
    gild(row, [0.042, capH + 0.026, 0.057], [-0.338, capH - 0.064, -depth], 0.005)
    shade(row, rowWidth * 0.45, 0.032, -0.039, rowWidth + 0.81, 0.948)
    const type = lettering(palette, row, line, size, capH, shadeIndex)
    type.position.z = 0.061
    folds.push((rise) => {
      const t = smooth(0.036 + i * 0.073, 0.726 + i * 0.082, rise)
      row.rotation.x = -0.306 * (1 - t)
      row.position.z = 0.078 + (0.055 + i * 0.101) * t
    })
  })
  if (!home) {
    const copy = p.lead || p.description
    const textHeight = lines.length === 3 ? 1.075 : 1.11
    const by = lines.length === 3 ? 1.97 : 2.387
    block(
      main,
      -0.355,
      by,
      -0.034,
      4.87,
      textHeight,
      0.16,
      themedInk(palette, ({ book }) => book.paragraph),
      0.025,
    )
    sheet(
      main,
      -0.355,
      by,
      0.053,
      4.87,
      textHeight,
      ink(bioPrint(palette, p.eyebrow, copy), { transparent: true }),
    )
  }
  if (hasButtons)
    p.actions.slice(0, 2).forEach((link, i) => {
      const hit = action(palette, main, link, i, offset + (i - 0.5) * 1.932, actionsY)
      hits.push(hit)
      folds.push(() => {
        hit.root.position.z = 0.451 + 0.194 * hit.lift
        hit.root.position.y = actionsY + 0.028 * hit.lift
      })
    })
  // Reserve the right page for the sculpture and its foreground leaf.
  const shift: Record<string, number> = {
    activities: -1.08, travel: -0.36, learnings: -0.97, eats: -0.94, work: -1.06,
  }
  const cards = mount(root, shift[p.id] ?? 0)
  if (p.id === 'work') cards.scale.x = 0.955
  p.tiles.forEach((tile, i) => hits.push(card(cards, tile, i, p.tiles.length, folds)))
  const gallery = p.rotation
  const tiles = hits.filter((hit) => hit.kind === 'tile')
  let nextRotation = 0
  let first = 0
  return {
    root,
    hits,
    fold(rise: number) {
      root.visible = rise > 0.001
      if (root.visible) for (const fn of folds) fn(rise)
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
