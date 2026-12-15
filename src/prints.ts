import * as T from 'three'
import type { BookPalette, Swatches } from './theme/BookPalette'
import type { Mode } from './theme/preferences'
import { pictures, assets, name, series, two, type Tile } from './content'

export type Ctx = CanvasRenderingContext2D
export type Paint = (ctx: Ctx, w: number, h: number) => void
export const cream = '#ffe3b2'
export function paper(w: number, h: number, draw: Paint) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const ctx = surface.getContext('2d', { willReadFrequently: true })!
  draw(ctx, w, h)
  const texture = new T.CanvasTexture(surface)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
export function themedPaper(
  palette: BookPalette,
  w: number,
  h: number,
  paint: (c: Ctx, w: number, h: number, swatches: Swatches, mode: Mode) => void,
) {
  const texture = paper(w, h, () => {})
  const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!
  palette.paint((swatches, mode) => {
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    paint(ctx, w, h, swatches, mode)
    ctx.restore()
    texture.needsUpdate = true
  })
  return texture
}

export function fade(c: Ctx, x: number, y: number, x2: number, y2: number, stops: string[]) {
  const ramp = c.createLinearGradient(x, y, x2, y2)
  stops.forEach((v, i) => ramp.addColorStop(i / (stops.length - 1), v))
  return ramp
}
export function fill(c: Ctx, color: string | CanvasGradient) {
  c.fillStyle = color
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
}
export function rand(seed = 43) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function grain(c: Ctx, strength = 13) {
  const w = c.canvas.width,
    h = c.canvas.height,
    data = c.getImageData(0, 0, w, h),
    buf = data.data,
    r = rand()
  for (let i = 0; i < buf.length; i += 4) {
    const delta = (r() - 0.5) * strength
    buf[i] += delta
    buf[i + 1] += delta
    buf[i + 2] += delta
  }
  c.putImageData(data, 0, 0)
}
export function printPhoto(c: Ctx, id: string, x: number, y: number, w: number, h: number, focus = 0.5) {
  const img = pictures[id],
    s = Math.max(w / img.width, h / img.height)
  const sw = w / s,
    sh = h / s
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) * focus, sw, sh, x, y, w, h)
}
export function stamp(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string | CanvasGradient,
  width: number,
  italic = false,
) {
  c.fillStyle = color
  c.font = italic ? `italic 900 ${size}px Inter` : `800 ${size}px Manrope`
  c.letterSpacing = `${-size * 0.032}px`
  c.fillText(text, x, y, width)
  c.letterSpacing = '0px'
}
export function isolines(c: Ctx, w: number, h: number, { book, ui }: Swatches, alpha: number) {
  c.save()
  c.scale(w / 1000, h / 1000)
  c.lineWidth = 1.6
  for (let i = -22; i < 47; i++) {
    c.beginPath()
    for (let j = -8; j <= 1010; j += 5) {
      const y =
        20 * i +
        j * 0.62 +
        36 * Math.sin(j * 0.015 + i * 0.16) +
        72 * Math.sin(j * 0.008 - i * 0.14) +
        13 * Math.cos(j * 0.026 - i * 0.18)
      c.lineTo(j, y)
    }
    c.strokeStyle = i % 8 === 0 ? book.foil : ui.sky
    c.globalAlpha = alpha * (0.6 + 0.4 * Math.cos(i * 0.6))
    c.stroke()
  }
  c.restore()
}
export function leather(w: number, h: number, palette?: BookPalette) {
  const paint = (c: Ctx, colors: string[]) => {
    fill(c, fade(c, 0, 0, 0, h, colors))
    grain(c, palette ? 35 : 23)
  }
  if (palette) return themedPaper(palette, w, h, (c, _w, _h, { book }) => paint(c, book.binding))
  return paper(w, h, (c) => paint(c, ['#453932', '#131313', '#302b2b', '#120f0e']))
}
export function pageEdges() {
  return paper(512, 256, (c, w, h) => {
    const r = rand()
    fill(c, '#efcea1')
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = `rgba(57,21,5,${0.08 + r() * 0.72})`
      c.fillRect(0, y, w, 0.6 + r() * 1.6)
      c.fillStyle = '#fff4d894'
      c.fillRect(r() * 70, y + 1, w, 0.7)
    }
    fill(c, fade(c, 0, 0, 0, h, ['#43230499', '#ffcd8922', '#fff9e548', '#451c02aa']))
    grain(c)
  })
}
export function jacket(palette: BookPalette) {
  return themedPaper(palette, 1280, 1152, (c, w, h, colors, mode) => {
    const { book, ui } = colors
    fill(c, fade(c, 0, 0, w, h, book.cover))
    isolines(c, w, h, colors, mode === 'dark' ? 0.32 : 0.14)
    fill(c, fade(c, 0, 0, w, 0, book.glaze))
    for (const i of [28, 38, 83]) {
      c.strokeStyle = fade(c, 0, 0, w, h, ['#8a6035', book.foil, '#a38759', book.foil])
      c.lineWidth = i === 28 ? 4 : 1
      c.strokeRect(i, i, w - 2 * i, h - 2 * i)
    }
    c.textAlign = 'center'
    stamp(c, name.toUpperCase().split('').join(' '), w / 2, h * 0.247, 32, book.foil, w * 0.8)
    stamp(c, series.split(' ')[0].toUpperCase(), w / 2, h * 0.49, 184, book.title, w * 0.8, true)
    stamp(
      c,
      series.split(' ').slice(1).join(' ').toUpperCase() + '.',
      w / 2,
      h * 0.634,
      162,
      fade(c, 155, 0, w - 150, 0, [ui.sky, ui['accent-mid'], ui['accent-end']]),
      w * 0.815,
      true,
    )
    stamp(c, '/ /', w / 2, h * 0.84, 85, book.foil, w * 0.45, true)
    grain(c, 14)
  })
}
export function turnPrint(palette: BookPalette, n: number, label: string) {
  return themedPaper(palette, 768, 680, (c, w, h, colors, mode) => {
    const { book, ui } = colors
    fill(c, fade(c, 0, 0, w, h, book.turn))
    isolines(c, w, h, colors, mode === 'dark' ? 0.33 : 0.13)
    c.strokeStyle = book.foil
    c.lineWidth = 2
    c.strokeRect(12, 12, w - 24, h - 24)
    c.strokeRect(19, 19, w - 38, h - 38)
    c.textAlign = 'center'
    stamp(c, two(n), w / 2, 343, 250, fade(c, 0, 150, 0, 330, [ui.sky, book.lowerNumber]), 500, true)
    stamp(c, label.toUpperCase(), w / 2, 437, 86, book.title, w * 0.86, true)
    stamp(c, series, w / 2, 591, 28, book.foil, 400, true)
    grain(c)
  })
}
export function tilePrint(t: Tile) {
  return paper(640, 600, (c, w, h) => paintTile(c, w, h, t))
}
export function paintTile(c: Ctx, w: number, h: number, t: Tile) {
    c.clearRect(0, 0, w, h)
    if (t.to === 'travel') {
      c.fillStyle = fade(c, 0, 0, w, h, ['#123f53', '#09232c'])
      c.fillRect(0, 0, w, h)
      c.strokeStyle = 'rgba(218,182,118,.35)'
      c.lineWidth = 2
      for (let n = 0; n < 14; n++) {
        c.beginPath()
        c.ellipse(w * .52, h * .43, 95 + n * 17, 54 + n * 13, -.28, 0, Math.PI * 2)
        c.stroke()
      }
      c.fillStyle = '#d0b27d'
      c.beginPath(); c.arc(w * .52, h * .38, 85, 0, Math.PI * 2); c.fill()
      c.strokeStyle = '#f7ddb1'; c.lineWidth = 8
      c.beginPath(); c.arc(w * .52, h * .38, 85, 0, Math.PI * 2); c.stroke()
      c.strokeStyle = '#247f87'; c.lineWidth = 13
      c.beginPath(); c.moveTo(280, 220); c.lineTo(350, 280); c.lineTo(388, 206); c.stroke()
    } else if (t.to === 'eats') {
      c.fillStyle = fade(c, 0, 0, w, h, ['#403020', '#121b1c'])
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e2cfae'; c.beginPath(); c.ellipse(325, 235, 170, 130, 0, 0, Math.PI * 2); c.fill()
      c.fillStyle = '#4b7063'; c.beginPath(); c.ellipse(325, 235, 123, 89, 0, 0, Math.PI * 2); c.fill()
      c.strokeStyle = '#eab675'; c.lineWidth = 7
      for (let i=0;i<6;i++) { c.beginPath(); c.arc(325,235,28+i*13,.3+i*.22,4.4+i*.12); c.stroke() }
    } else printPhoto(c, t.image, 0, 0, w, h, 0.475)
    fill(c, fade(c, 0, 0, 0, h, ['#0000', '#0000', '#0a0b0d05', '#05050797', '#06070af9', '#0a0909']))
    // Counter-skew the lettering on each slanted photo mount.
    c.save()
    c.transform(1, 0, 0.24, 1, -0.24 * h, 0)
    c.save()
    c.translate(70, 425)
    c.scale(4.43, 4.43)
    c.strokeStyle = 'white'
    c.lineWidth = 1.8
    c.lineJoin = c.lineCap = 'round'
    for (const d of assets.icons[t.icon] || []) c.stroke(new Path2D(d))
    c.restore()
    c.shadowBlur = 9
    c.shadowColor = '#000'
    const lines = t.label.split('\n')
    lines.forEach((s, i) => stamp(c, s, 193, lines.length === 1 ? 499 : 460 + i * 70, 66, 'white', 388))
    c.restore()
    grain(c, 6)
}
export function actionPrint(palette: BookPalette, label: string, primary: boolean) {
  return themedPaper(palette, 720, 172, (c, w, h, { book, ui }) => {
    const color = primary ? ui['on-accent'] : book.title
    c.beginPath()
    c.roundRect(4, 4, w - 8, h - 8, 27)
    c.fillStyle = primary ? fade(c, 0, 0, w, h, book.primary) : book.secondary
    c.fill()
    c.strokeStyle = primary ? ui.sky : book.ctaEdge
    c.lineWidth = 6
    c.stroke()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    stamp(c, label, 301, 86, 65, color, 495)
    c.strokeStyle = color
    c.lineWidth = 8
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(579, 86)
    c.lineTo(643, 86)
    c.moveTo(616, 57)
    c.lineTo(645, 86)
    c.lineTo(616, 115)
    c.stroke()
  })
}
export function bioPrint(palette: BookPalette, eye: string, body: string) {
  return themedPaper(palette, 1440, Math.round(1440 * 0.26), (c, w, _h, { book, ui }) => {
    c.textAlign = 'left'
    stamp(c, eye.toUpperCase().split('').join(' '), 30, 66, 38, ui.sky, w - 60)
    c.font = '600 58px Manrope'
    const lines: string[] = []
    let line = ''
    for (const word of body.split(' ')) {
      if (c.measureText(line + ' ' + word).width > w - 60) {
        lines.push(line)
        line = ''
      }
      line += (line ? ' ' : '') + word
    }
    lines.push(line)
    c.font = `600 ${Math.min(58, 215 / lines.length)}px Manrope`
    c.fillStyle = book.body
    lines.forEach((s, i) => c.fillText(s, 30, 155 + Math.min(72, 254 / lines.length) * i, w - 60))
  })
}
