import * as T from 'three'
import type { BookPalette, Swatches } from './theme/BookPalette'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Lettering, pictures } from './content'
import { paper, rand, cream } from './prints'

export type Point = [number, number]
export type Corner = [number, number, number]
export type Ink = string | T.Texture | T.Material
export function ink(surface: Ink, opts: T.MeshBasicMaterialParameters = {}): T.Material {
  if (surface instanceof T.Material) return surface
  return new T.MeshBasicMaterial({
    ...(typeof surface === 'string' ? { color: surface } : { map: surface }),
    side: T.DoubleSide,
    ...opts,
  })
}
export function themedInk(palette: BookPalette, getColor: (swatches: Swatches) => string) {
  const surface = new T.MeshBasicMaterial({ side: T.DoubleSide })
  palette.paint((swatches) => surface.color.set(getColor(swatches)))
  return surface
}
export function mount(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh<G extends T.BufferGeometry>(
  parent: T.Object3D,
  geometry: G,
  surface: Ink | T.Material[],
  x = 0,
  y = 0,
  z = 0,
) {
  const obj = new T.Mesh(geometry, Array.isArray(surface) ? surface : ink(surface))
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function block(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  surface: Ink | T.Material[],
  r = 0,
) {
  return mesh(
    parent,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    surface,
    x,
    y,
    z,
  )
}
export function sheet(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  surface: Ink,
) {
  return mesh(parent, new T.PlaneGeometry(w, h), surface, x, y, z)
}
export function quad(parent: T.Object3D, bl: Corner, br: Corner, tr: Corner, tl: Corner, surface: Ink) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([...bl, ...br, ...tr, ...tl], 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.computeVertexNormals()
  return mesh(parent, geo, surface)
}
export function gild(parent: T.Object3D, a: Corner, b: Corner, r = 0.008, color: Ink = cream) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const v = end.clone().sub(start)
  const center = start.addScaledVector(v, 0.5)
  const line = mesh(parent, new T.CylinderGeometry(r, r, v.length(), 6), color)
  line.position.copy(center)
  line.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return line
}
export function shade(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  opacity = 0.86,
) {
  const shadow = paper(128, 128, (c) => {
    const v = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    v.addColorStop(0, '#000f')
    v.addColorStop(0.5, '#000a')
    v.addColorStop(1, '#0000')
    c.fillStyle = v
    c.fillRect(0, 0, 128, 128)
  })
  return sheet(parent, x, y, z, w, h, ink(shadow, { transparent: true, opacity, depthWrite: false }))
}
// The outline and UVs are calculated in the same units as the printed photograph.
const cutoutTextures = new Map<string, T.Texture>()
export function dieCut(
  parent: T.Object3D,
  photo: string,
  points: Point[],
  origin: Point,
  scale: number,
  aspect = 1,
  rim = 0.014,
  openings: Point[][] = [],
  pierced = false,
  referenceWidth = 360,
  edgeColor = '#ffdfad',
) {
  const img = pictures[photo]
  let tex = cutoutTextures.get(photo)
  if (!tex) {
    tex = new T.Texture(img)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    tex.needsUpdate = true
    cutoutTextures.set(photo, tex)
  }
  const g = mount(parent)
  const vertex = ([x, y]: Point) =>
    new T.Vector2((x - origin[0]) * scale, (origin[1] - y) * scale * aspect)
  const outline = points.map(vertex)
  const shape = new T.Shape(outline)
  shape.holes = openings.map((loop) => new T.Path(loop.map(vertex)))
  const board = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.038,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: rim,
    bevelThickness: 0.012,
  })
  // On intricate cutouts, keep the gaps between cables and other fine details
  // open through both caps. Only the outer, gilded edge is continuous.
  const geo = pierced ? board : new T.ShapeGeometry(shape)
  const uv = geo.getAttribute('uv'),
    v = geo.getAttribute('position')
  for (let i = 0; i < v.count; i++)
    uv.setXY(
      i,
      (v.getX(i) / scale + origin[0]) / referenceWidth,
      1 - (origin[1] - v.getY(i) / scale / aspect) / ((referenceWidth * img.height) / img.width),
    )
  const print = ink(tex, { alphaTest: 0.35 })
  const backing = pierced ? print : ink('#dfb987')
  mesh(g, board, [backing, ink('#996d45')], 0, 0, -0.055).castShadow = true
  if (!pierced) mesh(g, geo, print, 0, 0, 0.005)
  const rimVertices: number[] = []
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      b = outline[(i + 1) % outline.length],
      theta = Math.atan2(b.y - a.y, b.x - a.x)
    const dx = Math.sin(theta) * rim,
      dy = -Math.cos(theta) * rim
    const A = [a.x + dx, a.y + dy, 0.006],
      B = [b.x + dx, b.y + dy, 0.006]
    const C = [b.x - dx, b.y - dy, 0.006],
      D = [a.x - dx, a.y - dy, 0.006]
    rimVertices.push(...A, ...B, ...C, ...A, ...C, ...D)
  }
  const trim = new T.BufferGeometry()
  trim.setAttribute('position', new T.Float32BufferAttribute(rimVertices, 3))
  mesh(g, trim, edgeColor)
  return g
}
export function cutoutPortrait(parent: T.Object3D, formal = false) {
  if (formal) {
    const path: Point[] = [
      [92, 207],
      [99, 178],
      [90, 159],
      [89, 139],
      [95, 110],
      [101, 92],
      [106, 84],
      [145, 65],
      [150, 59],
      [151, 50],
      [147, 45],
      [146, 36],
      [147, 33],
      [149, 33],
      [149, 20],
      [153, 11],
      [160, 5],
      [169, 3.7],
      [177, 5],
      [183, 9],
      [187, 15],
      [188, 23],
      [188, 34],
      [186, 50],
      [181, 60],
      [183, 66],
      [193, 71],
      [208, 81],
      [214, 88],
      [224, 131],
      [225, 159],
      [217, 183],
      [212, 207],
    ]
    return dieCut(parent, 'portrait-room', path, [157, 207], 0.0233, 1, 0.011)
  }
  const canvas = document.createElement('canvas')
  canvas.width = 360
  canvas.height = 720
  const c = canvas.getContext('2d')!
  c.drawImage(pictures.jon, 0, 0, 360, 720)
  const pixels = c.getImageData(0, 0, 360, 720).data
  const left: Point[] = [],
    right: Point[] = []
  for (let y = 5; y <= 625; y += 4) {
    let a = 0,
      b = 359
    while (a < 359 && pixels[(y * 360 + a) * 4 + 3] < 135) a++
    while (b > 0 && pixels[(y * 360 + b) * 4 + 3] < 135) b--
    if (a < b) {
      left.push([a + 0.6, y])
      right.push([b + 0.4, y])
    }
  }
  return dieCut(parent, 'jon', [...left, ...right.reverse()], [180, 625], 0.0072, 1, 0.012, [], false, canvas.width, '#ffcc57')
}
export function cyclist(parent: T.Object3D) {
  const trace: Point[] = [
    [156, 416],
    [172, 355],
    [192, 341],
    [219, 329],
    [241, 321],
    [248, 316],
    [241, 304],
    [240, 288],
    [244, 278],
    [254, 274],
    [265, 273],
    [261, 261],
    [250, 256],
    [239, 259],
    [233, 253],
    [235, 245],
    [247, 221],
    [253, 211],
    [242, 206],
    [249, 197],
    [260, 189],
    [269, 188],
    [273, 193],
    [283, 190],
    [286, 185],
    [293, 182],
    [304, 184],
    [310, 187],
    [327, 197],
    [323, 203],
    [328, 217],
    [326, 229],
    [321, 240],
    [333, 240],
    [344, 245],
    [350, 255],
    [351, 266],
    [349, 277],
    [358, 273],
    [354, 307],
    [344, 322],
    [329, 329],
    [332, 344],
    [326, 359],
    [314, 369],
    [295, 416],
  ]
  return dieCut(parent, 'ridgeline', trace, [262, 397], 0.0176, 1.045, 0.011)
}
export function forest(parent: T.Object3D, side: number) {
  const map = paper(1600, 380, (c, w, h) => {
    const r = rand(side > 0 ? 2 : 183)
    const row = Array.from({ length: 78 }, (_, i) => {
      const x = (w * (i + r())) / 78,
        dist = side > 0 ? x / w : 1 - x / w
      const y = 277 - 55 * dist - 56 * Math.sin(7 * dist + 2.6)
      const height = Math.min(y - 20, (r() * 0.75 + 0.22) * (0.235 + 0.357 * dist) * h)
      return { x, y, height }
    })
    for (const { x, y, height } of row.sort((a, b) => b.height - a.height)) {
      c.save()
      c.translate(x, y)
      c.scale(height / 154, height / 154)
      c.fillStyle = '#171c17'
      c.fillRect(-2, -154, 4, 244)
      c.fillStyle = '#091712'
      c.fillRect(-25, -13, 52, 230)
      for (let j = 19; j >= 0; j--) {
        const t = 7 * j - 155
        for (const k of [-1, 1]) {
          const center = t + r() * 6
          const len = k * (4 + 1.83 * j) * (0.72 + r() * 0.35)
          c.beginPath()
          c.moveTo(0, center - 5)
          for (let f = 0; f < 11; f++) c.lineTo((len * f) / 10, center + f * (1.5 + j * 0.038) + r() * 5)
          for (let f = 10; f >= 0; f--) c.lineTo((len * f) / 10, center + f * 1.15 + 11 + r() * 6)
          c.closePath()
          c.fillStyle = k > 0 ? '#101b16' : '#29322b'
          c.fill()
          c.beginPath()
          c.moveTo(0, center - 4)
          for (let f = 1; f < 10; f++) c.lineTo((len * f) / 10, center + f * 1.7 + r() * 5)
          c.strokeStyle = k > 0 ? '#675b36' : '#efc47a'
          c.lineWidth = k > 0 ? 1 : 1.65
          c.stroke()
        }
      }
      c.restore()
    }
  })
  sheet(parent, 0, 0, 0, 5.33, 1.29, ink(map, { alphaTest: 0.38 }))
}
// Several glyphs can share a single mesh and a continuous gradient.
export function lettering(
  palette: BookPalette,
  parent: T.Object3D,
  line: Lettering,
  maxW: number,
  maxH: number,
  variant: number,
) {
  const h = Math.min(maxH, maxW / line.width)
  const vectors = (loop: Point[]) => loop.map(([x, y]) => new T.Vector2((x * h) / 4096, (y * h) / 4096))
  const shapes = line.shapes.map(([outer, ...counters]) => {
    const shape = new T.Shape(vectors(outer))
    shape.holes = counters.map((points) => new T.Path(vectors(points)))
    return shape
  })
  const geo = new T.ExtrudeGeometry(shapes, {
    depth: 0.132,
    curveSegments: 5,
    bevelEnabled: true,
    bevelSize: 0.0015,
    bevelThickness: 0.002,
    bevelSegments: 1,
  })
  const pts = geo.getAttribute('position')
  const colors = new T.BufferAttribute(new Float32Array(pts.count * 3), 3)
  geo.setAttribute('color', colors)
  const mat = new T.MeshBasicMaterial({ vertexColors: true })
  const side = new T.MeshLambertMaterial()
  palette.paint(({ book, ui }, mode) => {
    const start = new T.Color(ui.sky)
    const mid = new T.Color(ui['accent-mid'])
    const end = new T.Color(ui['accent-end'])
    const ink = new T.Color(variant === 0 ? book.title : book.subtitle)
    const color = new T.Color()
    side.color.set(variant === 2 ? book.accentEdge : book.typeEdge)
    for (let i = 0; i < pts.count; i++) {
      const u = pts.getX(i) / (h * line.width),
        v = pts.getY(i) / h
      if (variant === 2) {
        if (u < 0.59) color.copy(start).lerp(mid, Math.pow(Math.max(0, u / 0.59), 2))
        else color.copy(mid).lerp(end, Math.min(1, (u - 0.59) / 0.41))
        color.multiplyScalar(0.76 + v * 0.29)
      } else {
        color
          .copy(ink)
          .multiplyScalar(mode === 'light' ? 1 : variant === 0 ? 0.87 + 0.16 * v : 0.47 + 0.49 * v)
      }
      colors.setXYZ(i, color.r, color.g, color.b)
    }
    colors.needsUpdate = true
  })
  const g = mount(parent)
  mesh(g, geo, [mat, side])
  return g
}
