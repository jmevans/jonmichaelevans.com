import * as T from 'three'
import { BookPalette } from './theme/BookPalette'
import { block, ink, themedInk, mesh, mount, quad, gild, type Corner } from './paper'
import { jacket, leather, pageEdges, turnPrint } from './prints'
import { atlas } from './atlas'
import { chapters } from './content'
import { smooth, type Frame } from './motion'

export const width = 5.81,
  depth = 3.64
const hinge = 0.58
export function surface(x: number) {
  const u = Math.min(1, Math.abs(x) / width)
  return 0.285 + 0.27 * (1 - Math.exp(-18 * u)) - 0.132 * u * u + 0.062 * Math.sin(Math.PI * u)
}

// Map the closed shape of a page block from its cross-section. Every layer
// follows the little arch near the binding before tapering at the fore edge.
function stitched(parent: T.Group, side: number, top: T.Material, edges: T.Material) {
  const n = 72
  const bands = (kind: 'front' | 'rear' | 'page' | 'edge') => {
    const strips = kind === 'edge' ? 1 : n
    const pos: number[] = [],
      uv: number[] = [],
      index: number[] = [],
      shading: number[] = []
    for (let i = 0; i <= strips; i++) {
      const u = kind === 'edge' ? 1 : i / strips
      const x = side * (0.018 + u * width)
      const h = surface(x)
      for (let v = 0; v < 2; v++) {
        const p = kind === 'page',
          outer = kind === 'edge'
        const z = outer
          ? depth * (i * 2 - 1)
          : p
            ? depth * (1 - 2 * v)
            : depth * (kind === 'front' ? 1 : -1)
        pos.push(x, p ? h : 0.148 + (h - 0.148) * v, z)
        uv.push(p ? 0.5 + 0.5 * side * u : i / strips, v)
        const light = p ? 1 - 0.67 * Math.exp(-u * 20) - 0.074 * u ** 7 : 0.35 + 0.53 * v
        shading.push(light, light, light)
      }
      if (i < strips) {
        const a = 2 * i
        if (side > 0) index.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
        else index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(shading, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    const part = mesh(parent, g, kind === 'page' ? top : edges)
    if (kind === 'page') part.receiveShadow = true
  }
  bands('page')
  bands('front')
  bands('rear')
  bands('edge')
  for (const ratio of [0.18, 0.42, 0.68, 0.9]) {
    const points = []
    for (let j = 0; j <= n; j++) {
      const x = side * (0.018 + (j * width) / n)
      points.push(new T.Vector3(x, 0.148 + (surface(x) - 0.148) * ratio, depth + 0.003))
    }
    const geo = new T.BufferGeometry().setFromPoints(points)
    parent.add(new T.Line(geo, new T.LineBasicMaterial({ color: ratio > 0.65 ? '#ecd5a1' : '#78552c' })))
  }
}

function ribbon(parent: T.Group, palette: BookPalette) {
  const ribbon = [0, 1, 2, 3].map((index) => themedInk(palette, ({ book }) => book.ribbon[index]))
  const s = mount(parent, 1.39, 0.266, depth - 0.04)
  const verts: Corner[] = [
    [0, 0, 0],
    [0.01, -0.011, 0.219],
    [0.022, -0.045, 0.29],
    [0.03, -0.112, 0.327],
    [0.057, -0.284, 0.39],
    [0.083, -0.367, 0.427],
  ]
  const p = (i: number, d: number): Corner => [verts[i][0] + d, verts[i][1], verts[i][2]]
  for (let j = 0; j < verts.length - 1; j++) {
    const a = p(j, -0.134),
      b = p(j, 0.134),
      l = p(j + 1, -0.134),
      r = p(j + 1, 0.134)
    quad(s, l, r, b, a, ribbon[j < 1 ? 0 : j < 3 ? 1 : 2])
    for (const d of [-0.108, 0.108]) gild(s, p(j, d), p(j + 1, d), 0.0045, ribbon[3])
  }
  const tip = p(5, 0),
    left = p(5, -0.134),
    right = p(5, 0.134)
  for (const pt of [left, right]) {
    const end: Corner = [pt[0] + 0.015, pt[1] - 0.104, pt[2] + 0.038]
    quad(s, pt, tip, end, end, ribbon[2])
  }
}
export function binding(parent: T.Group, palette: BookPalette) {
  const top = new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: T.DoubleSide })
  const edge = new T.MeshBasicMaterial({ map: pageEdges(), vertexColors: true, side: T.DoubleSide })
  const coverInks = new BookPalette(palette.current)
  const leatherInk = ink(leather(512, 512, palette))
  const piping = themedInk(palette, ({ book }) => book.binding[2])
  const pivot = mount(parent, 0, hinge)
  for (const side of [-1, 1]) {
    const wing = side < 0 ? mount(pivot, 0, -hinge) : mount(parent)
    const center = side * 2.99
    const board = block(wing, center, 0.077, 0, 5.984, 0.154, 7.595, leatherInk, 0.059)
    board.castShadow = true
    block(wing, center, 0.162, 0, 5.927, 0.02, 7.46, '#95692e', 0.009)
    block(wing, center, 0.177, 0, 5.908, 0.013, 7.427, piping, 0.006)
    gild(wing, [side * 0.054, 0.085, 3.8], [side * 5.937, 0.085, 3.8], 0.006, '#c39553')
    stitched(wing, side, top, edge)
    if (side < 0) {
      const cover = quad(
        wing,
        [-0.084, -0.005, 3.694],
        [-5.882, -0.005, 3.694],
        [-5.882, -0.005, -3.694],
        [-0.084, -0.005, -3.694],
        jacket(coverInks),
      )
      cover.castShadow = true
    } else ribbon(wing, palette)
  }
  const spine = mesh(parent, new T.CylinderGeometry(0.146, 0.146, 7.634, 36), leatherInk, 0, 0.104, 0)
  spine.rotation.x = Math.PI / 2
  for (const z of [-3.825, 3.825]) {
    const cap = mount(parent, 0, 0.11, z)
    mesh(cap, new T.TorusGeometry(0.118, 0.012, 6, 24), '#ddb377')
  }
  return (open: number) => {
    if (open < 1) coverInks.setMode(palette.current)
    pivot.rotation.z = -Math.PI * (1 - open)
    parent.position.x = -2.978 * (1 - smooth(0.03, 0.874, open))
  }
}

export function turningLeaf(parent: T.Group, palette: BookPalette) {
  const n = 56,
    m = 16
  const plates = [0, 1].map((back) => {
    const geo = new T.PlaneGeometry(1, 1, n, m)
    const mat = new T.MeshLambertMaterial({ side: back ? T.BackSide : T.FrontSide, transparent: true })
    const obj = mesh(parent, geo, mat)
    obj.frustumCulled = false
    obj.castShadow = true
    const uv = geo.getAttribute('uv')
    for (let j = 0; j < uv.count; j++) if (back) uv.setX(j, 1 - uv.getX(j))
    return { obj, geo, mat, back }
  })
  const prints = new Map<number, { inks: BookPalette; texture: T.CanvasTexture }>()
  function page(index: number) {
    if (!prints.has(index)) {
      const inks = new BookPalette(palette.current)
      prints.set(index, { inks, texture: turnPrint(inks, index + 1, chapters[index].label) })
    }
    const print = prints.get(index)!
    print.inks.setMode(palette.current)
    return print.texture
  }
  return (t: number, frame: Frame) => {
    const d = frame.direction
    const wave = Math.sin(t * Math.PI)
    for (const { obj, mat, geo, back } of plates) {
      obj.visible = t > 0.0001 && t < 0.9999
      if (!obj.visible) continue
      mat.map = page((back ? d > 0 : d < 0) ? frame.destination : frame.source)
      mat.opacity = smooth(0, 0.063, Math.min(t, 1 - t))
      const v = geo.getAttribute('position')
      for (let j = 0; j <= m; j++) {
        let x = 0,
          y = 0.329
        for (let i = 0; i <= n; i++) {
          const u = i / n
          const theta = t * Math.PI + wave * (0.679 - 1.286 * u + 0.255 * (0.5 - j / m))
          if (i !== 0) {
            x += (width / n) * Math.cos(theta) * d
            y += (width / n) * Math.sin(theta)
          }
          const jj = j * (n + 1) + (d > 0 ? i : n - i)
          v.setXYZ(
            jj,
            x,
            y + (surface(u * width) - 0.285) * (1 - wave),
            (j / m - 0.5) * depth * 2 + 0.11 * u * wave,
          )
        }
      }
      v.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
}
