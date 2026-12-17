import * as T from 'three'
import { mount, shade, mesh, dieCut, forest, ink, gild, quad, sheet, type Point } from './paper'
import { fade, grain, rand, paper, fill } from './prints'
import { surface } from './binding'
import { smooth } from './motion'
type Animate = (value: number) => void
const rad = Math.PI / 2

export function score(parent: T.Group, x: number, z: number, width: number) {
  const foot = mount(parent, x, surface(x) + 0.014, z)
  const smudge = shade(foot, 0, 0, -0.031, width * 1.25, 0.57, 0.87)
  smudge.rotation.x = -rad
  const tab = mount(foot, 0, 0.006)
  const a = width / 2
  quad(tab, [-a, 0, 0], [a, 0, 0], [a - 0.09, 0, -0.17], [-a + 0.09, 0, -0.17], '#c09964')
  gild(tab, [-a, 0, 0], [a, 0, 0], 0.006, '#65442c')
  return foot
}

// Each fold pivots about a fixed score on the horizontal sheet. The motion
// preserves the shape and thickness of each cardboard piece, including in reverse.
export function hinge(
  parent: T.Group,
  x: number,
  z: number,
  yaw: number,
  start: number,
  end: number,
  folds: Animate[],
  options: { ahead?: boolean; lean?: number; clearance?: number } = {},
) {
  const y = surface(x) + (options.clearance ?? 0.024)
  const foot = mount(parent, x, y, z)
  const flap = mount(foot)
  const mountains = options.ahead
  folds.push((value) => {
    const p = smooth(start, end, value)
    foot.visible = p > 0.002
    const slide = smooth(0.07, 0.9, p)
    // In the folded state the tab rests inside the page. As it lifts, its
    // attachment travels forward on a parallel fold. This keeps all the
    // cutouts facing downstage while the layers unfold from back to front.
    const retreat = mountains ? 0 : Math.max(0, z + 0.916)
    foot.position.y = y - (mountains ? 0.343 : 0.473) * (1 - smooth(0.016, 0.244, p))
    foot.position.z = z - retreat * (1 - slide)
    foot.rotation.y = yaw * smooth(0.38, 0.96, p)
    flap.rotation.x = rad * (1 - p) + (options.lean ?? 0) * p
  })
  return flap
}

function ridge(g: T.Group, tall: boolean) {
  const top: Point[] = tall
    ? [
        [0, 245],
        [12, 218],
        [22, 199],
        [36, 170],
        [55, 157],
        [73, 163],
        [89, 152],
        [103, 155],
        [117, 142],
        [126, 142],
        [137, 150],
        [150, 133],
        [166, 129],
        [184, 136],
        [194, 127],
        [204, 121],
        [211, 109],
        [219, 107],
        [230, 95],
        [239, 101],
        [245, 107],
        [251, 115],
        [258, 110],
        [265, 118],
        [272, 125],
        [278, 140],
        [289, 146],
        [305, 149],
        [317, 169],
        [330, 187],
        [340, 198],
        [359, 213],
      ]
    : [
        [0, 289],
        [13, 252],
        [34, 235],
        [45, 236],
        [73, 207],
        [77, 203],
        [91, 209],
        [107, 202],
        [125, 187],
        [137, 173],
        [143, 173],
        [149, 180],
        [158, 170],
        [168, 176],
        [174, 169],
        [183, 171],
        [200, 163],
        [208, 173],
        [218, 181],
        [235, 210],
        [249, 212],
        [264, 238],
        [277, 232],
        [291, 217],
        [309, 222],
        [318, 234],
        [328, 237],
        [349, 253],
        [359, 271],
      ]
  const base = tall ? 340 : 321
  const points: Point[] = [...top, [359, base], [0, base]]
  return dieCut(g, 'alpine', points, [180, base], 0.0153, tall ? 1.128 : 1.23, 0.009)
}
function solarDisc(g: T.Group) {
  const disk = paper(512, 512, (c, w, h) => {
    fill(c, fade(c, 0, 0, 0, h, ['#ffffd1', '#ffdc83', '#ff9246', '#db4828']))
    c.fillStyle = '#ffc273'
    c.fillRect(48, h * 0.7, w * 0.8, 3)
    c.fillRect(0, h * 0.73, w, 6)
    grain(c)
  })
  mesh(g, new T.CircleGeometry(0.94, 96), disk)
  for (const r of [0.942, 1.056, 1.224]) {
    mesh(g, new T.RingGeometry(r, r + (r === 0.942 ? 0.021 : 0.008), 100), '#ffda8a')
  }
  const streaks: number[] = []
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48
    for (const r of [1.077, 1.134 + (i % 4 === 0 ? 0.17 : 0.038)])
      streaks.push(Math.sin(a) * r, Math.cos(a) * r, 0)
  }
  const m = new T.BufferGeometry()
  m.setAttribute('position', new T.Float32BufferAttribute(streaks, 3))
  g.add(new T.LineSegments(m, new T.LineBasicMaterial({ color: '#ffca68' })))
  const paperGlow = paper(256, 256, (c) => {
    const v = c.createRadialGradient(128, 128, 24, 128, 128, 128)
    v.addColorStop(0, '#ffae54b3')
    v.addColorStop(0.55, '#fc9b452b')
    v.addColorStop(1, '#f9863200')
    fill(c, v)
  })
  sheet(
    g,
    0,
    0,
    -0.01,
    5.8,
    5.8,
    ink(paperGlow, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
}

function grove(parent: T.Group, seed: number) {
  const rng = rand(seed)
  for (let i = 0; i < 5; i++) {
    const h = i === 2 ? 1.0 : 0.22 + rng() * 0.455
    const tree = mount(parent, (i - 2) * 0.226, -0.047, 0.148 * Math.abs(i - 2) + rng() * 0.093)
    tree.scale.set(h * (0.87 + 0.24 * rng()), h, h)
    tree.rotation.y = rng() * 0.36 - 0.18
    const colors = [
      ['#103d40', '#0f6060'],
      ['#0c3235', '#135548'],
      ['#0d2f2e', '#195d4a'],
      ['#17453b', '#38816b'],
    ][(i + seed) % 4]
    for (const side of [-1, 1]) {
      const xy: Point[] = [
        [0, 1],
        [0, 0],
        [0.021, 0],
        [0.021, 0.133],
      ]
      for (let k = 5; k >= 0; k--) {
        const y = 1 - (k + 1) * 0.145,
          w = 0.101 + 0.038 * k
        xy.push([w, y], [w * 0.554, y + 0.129])
      }
      const profile = new T.Shape(xy.map(([x, y]) => new T.Vector2(x * side, y)))
      const geo = new T.ExtrudeGeometry(profile, {
        bevelSize: 0.0032,
        bevelThickness: 0.004,
        bevelSegments: 1,
        depth: 0.014,
      })
      const half = mesh(tree, geo, [ink(colors[side === 1 ? 0 : 1]), ink('#e5ba7c')])
      half.rotation.y = side * 0.455
      half.castShadow = true
    }
    gild(tree, [0, 0, 0.018], [0, 0.984, 0.018], 0.003, '#eec677')
  }
}

function riseLine(g: T.Group, w: number, h: number, seed: number, base = 0) {
  const r = rand(seed)
  const line = []
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    const height = 0.54 + 0.34 * Math.cos(t * 6.28 + seed) + 0.12 * r()
    line.push(new T.Vector2(w * (t - 0.5), base + height * (h - base)))
  }
  const path = new T.Shape([...line, new T.Vector2(w / 2, 0), new T.Vector2(-w / 2, 0)])
  const geo = new T.ExtrudeGeometry(path, { depth: 0.036, bevelEnabled: false })
  const map = paper(512, 160, (c, w, h) => {
    fill(c, fade(c, 0, 0, 0, h, ['#1d4d51', '#346b65', '#0e2526']))
    c.strokeStyle = '#c9a87399'
    c.lineWidth = 1.4
    for (let j = 0; j < 9; j++) {
      c.beginPath()
      for (let k = 0; k < w; k += 4) c.lineTo(k, 35 + j * 13 + 18 * Math.cos(k * 0.017 + j * 0.16))
      c.stroke()
    }
    grain(c, 19)
  })
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + geo.attributes.position.getX(i) / w, geo.attributes.position.getY(i) / h)
  mesh(g, geo, [ink(map), ink('#eec78c')])
  const trim = new T.BufferGeometry().setFromPoints(line.map((p) => new T.Vector3(p.x, p.y, 0.041)))
  g.add(new T.Line(trim, new T.LineBasicMaterial({ color: '#ffe3af' })))
}

export function landscape(parent: T.Group) {
  const root = mount(parent),
    folds: Animate[] = []
  const sun = hinge(root, 3.01, -3.285, 0, 0.002, 0.361, folds, { ahead: true })
  const fan = mount(sun, 0, 3.06, 0)
  solarDisc(fan)
  quad(
    sun,
    [-0.265, 0, -0.021],
    [0.265, 0, -0.021],
    [0.088, 2.301, -0.021],
    [-0.088, 2.301, -0.021],
    '#df9951',
  )
  gild(sun, [0, 0, -0.014], [0, 2.153, -0.014], 0.023, '#fed58c')
  const left = hinge(root, -2.07, -2.886, 0.093, 0.047, 0.441, folds, { ahead: true })
  const high = ridge(left, true)
  high.scale.set(1.239, 0.984, 1)
  const right = hinge(root, 2.505, -2.787, -0.199, 0.071, 0.49, folds, { ahead: true, lean: 0.015 })
  ridge(right, false).scale.set(-1.102, 0.987, 1)
  const blue = hinge(root, -2.753, -2.167, 0.26, 0.131, 0.516, folds, { ahead: true })
  ridge(blue, false).scale.set(0.943, 0.807, 1)
  // Close the gap at the spine and cover the square foot of the tree strips.
  const valley = hinge(root, 0, -1.94, 0, 0.163, 0.546, folds, { ahead: true })
  riseLine(valley, 2.46, 1.25, 3)
  for (const side of [-1, 1]) {
    const screen = hinge(root, side * 2.77, -1.5, -side * 0.16, 0.184, 0.561, folds, { ahead: true })
    forest(mount(screen, 0, 1.018, 0), side)
    riseLine(screen, 5.22, 1.33, side > 0 ? 5 : 3, 0.7)
    const crags = hinge(root, side * 2.964, -1.089, -side * 0.165, 0.225, 0.603, folds, { ahead: true })
    riseLine(crags, 4.85, 1.165, side > 0 ? 19 : 93)
  }
  const locations = [
    [-4.728, -1.52, 2.785],
    [-4.889, -0.71, 1.68],
    [-4.942, 1.179, 1.249],
    [-1.589, -1.262, 1.61],
    [4.718, -1.59, 1.54],
    [4.891, -0.45, 1.725],
    [4.736, 1.484, 1.316],
    [1.608, -1.41, 1.945],
  ]
  for (const [i, [x, z, h]] of locations.entries()) {
    const pivot = hinge(root, x, z, -x * 0.025, 0.076 + i * 0.014, 0.58 + i * 0.029, folds, {
      ahead: true,
    })
    const fir = mount(pivot)
    fir.scale.set(h * 0.79, h, h * 0.56)
    grove(fir, i * 451 + 37)
  }
  // The compact layout moves the photo cards off the page. A pair of
  // folded tree stands occupy their former position inside the two cutouts.
  const foreground = mount(root)
  for (const side of [-1, 1]) {
    const fir = hinge(foreground, side * 1.05, 1.07, side * 0.09, 0.48, 0.94, folds)
    fir.scale.set(1.07, side === 1 ? 1.28 : 1.19, 0.58)
    grove(fir, side === 1 ? 9 : 41)
  }
  return (value: number, compact: boolean) => {
    foreground.visible = compact
    root.visible = value > 0.001
    if (root.visible) for (const animate of folds) animate(value)
  }
}
