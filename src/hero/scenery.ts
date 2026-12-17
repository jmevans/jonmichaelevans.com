import type { Group } from 'three'
import { pictures, type Chapter } from '../content'
import { createGlobe } from '../globe'
import { hinge, score } from '../landscape'
import { smooth } from '../motion'
import { cutoutPortrait, dieCut, gild, mount, quad, type Corner, type Point } from '../paper'
import { fade, fill, grain, paper } from '../prints'
import { createSurfCutout } from '../surf'
import shapes from './plates.json'

type Plate = {
  image: string
  x: number
  scale: number
  stripHeight: number
  origin: number[]
  outline: number[][]
  holes?: number[][][]
  wires?: number[][][]
}
type Fold = (progress: number) => void
const plates: Record<string, Plate> = shapes
const point = ([x, y]: number[]): Point => [x, y]

// Bend a strip of kraft paper between the pop-up and the foreground cards.
// The curve hides the joint at the base of the print, including at oblique angles.
function paperStrip(holder: Group, left: boolean, height: number) {
  const stock = paper(512, 128, (c, w, h) => {
    fill(c, fade(c, 0, 0, w, h, ['#f9d694', '#c99555', '#a56930']))
    c.fillStyle = '#50220335'
    for (let i = 1; i < 14; i++) c.fillRect(i * w / 14, 0, 1, h)
    grain(c, 25)
  })
  const corner = (t: number, top: boolean): Corner => {
    const x = left ? -1.56 + 3.58 * t : 2.15 * t - 0.02
    const slope = left ? smooth(-1.25, 1.08, x) : smooth(-0.18, 0.74, x)
    const low = left ? 0.28 : 0.03
    return [left ? x : -x, top ? low + (height - low) * slope : -0.028, 0.06 + 0.23 * Math.sin(Math.PI * t)]
  }
  for (let i = 0; i < 14; i++) {
    const start = i / 14
    const end = (i + 1) / 14
    const a = corner(start, true)
    const b = corner(end, true)
    const panel = quad(holder, corner(start, false), corner(end, false), b, a, stock)
    const uv = panel.geometry.attributes.uv
    uv.setX(0, start).setX(1, end).setX(2, end).setX(3, start)
    gild(holder, a, b, 0.012, '#ffdf94')
  }
}

// Each contour is measured on its source WebP. Only the pixels inside the
// silhouette are mapped to the front of the board. The type is set separately.
function stand(root: Group, key: string, folds: Fold[], left: boolean) {
  const plate = plates[key]
  const x = plate?.x ?? (left ? -4.04 : 4)
  const z = left ? 0.26 : 0.11
  const yaw = left ? 0.095 : -0.11
  const foot = score(root, x, z, key === 'globe' ? 1.43 : 2.12)
  foot.rotation.y = yaw
  folds.push(rise => { foot.visible = rise > 0.23 })
  const holder = hinge(root, x, z, yaw, left ? 0.24 : 0.33, left ? 0.78 : 0.865, folds,
    { lean: key === 'globe' ? 0 : -0.052 })
  if (key === 'globe') {
    holder.scale.setScalar(0.83)
    const globe = createGlobe(holder)
    folds.push(globe.fold)
    return globe
  }

  if (key === 'jon') {
    cutoutPortrait(holder)
    paperStrip(holder, left, 0.72)
  } else if (key === 'surfer') createSurfCutout(holder)
  else printPlate(holder, plate, left)
  // Two paper gussets keep each raised figure attached when viewed from the side.
  for (const side of [-1, 1]) {
    const brace = mount(holder, side * 0.55, 0, -0.058)
    quad(brace, [0, 0, 0], [0, 0, -0.7], [0, 0.95, 0], [0, 0.95, 0], '#966834')
    gild(brace, [0, 0, -0.7], [0, 0.95, 0], 0.009)
    folds.push(rise => { brace.scale.z = Math.max(0.001, (rise - 0.5) * 2) })
  }
}

function printPlate(holder: Group, plate: Plate, left: boolean) {
  const { image, outline, origin, scale, holes } = plate
  dieCut(holder, image, outline.map(point), point(origin), scale, 1, 0.012,
    holes?.map(loop => loop.map(point)), false,
    pictures[image].naturalWidth, '#ffcc57')
  const at = ([x, y]: number[]): Corner => [(x - origin[0]) * scale, (origin[1] - y) * scale, 0.006]
  for (const [a, b] of plate.wires ?? []) gild(holder, at(a), at(b), 0.013, '#c5420c')
  paperStrip(holder, left, plate.stripHeight)
}

export function scenery(root: Group, chapter: Chapter, folds: Fold[]) {
  const left = mount(root)
  const right = mount(root)
  stand(left, chapter.portrait, folds, true)
  const globe = stand(right, chapter.subject, folds, false)
  return {
    globe,
    // Keep the foreground cards clear of the nose of the surfboard.
    cardOffset: chapter.subject === 'surfer' ? -1.16 : 0,
    compact(value: boolean) {
      left.position.x = value ? 1.37 : 0
      right.position.x = -left.position.x
    },
  }
}
