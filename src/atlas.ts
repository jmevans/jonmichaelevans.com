import type { BookPalette } from './theme/BookPalette'
import { paper, themedPaper, rand, grain, fill, fade, type Ctx } from './prints'
import { series } from './content'

export function sky(palette: BookPalette) {
  return themedPaper(palette, 1920, 1080, (c, w, h, { book }, mode) => {
    fill(c, fade(c, 0, 0, 0, h, book.sky))
    const halo = (x: number, y: number, rx: number, ry: number, rgb: string) => {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const ramp = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      ramp.addColorStop(0, rgb)
      ramp.addColorStop(1, rgb.slice(0, 7) + '00')
      c.fillStyle = ramp
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    halo(w * 0.31, h * 0.36, 806, 488, book.glow[0])
    halo(w * 0.708, h * 0.368, 621, 398, book.glow[1])
    halo(w * 0.552, h * 0.814, 808, 201, book.glow[2])
    const r = rand(3231)
    if (mode === 'light') halo(w * 0.5, h * 0.917, w * 0.39, h * 0.06, '#1b2b4933')
    const stars = mode === 'dark' ? 820 : 0
    for (let i = 0; i < stars; i++) {
      const x = r() * w,
        y = h * r() * 0.8,
        radius = 0.3 + Math.pow(r(), 5) * 1.27
      c.fillStyle = `rgba(192,234,255,${(0.04 + r() * 0.6) * (1 - y / h)})`
      c.beginPath()
      c.arc(x, y, radius, 0, 6.3)
      c.fill()
      if (i % 97 === 9) {
        halo(x, y, 21, 21, '#baf6ff88')
        c.fillStyle = '#d8fbff88'
        c.fillRect(x - 0.5, y - 5, 1, 10)
        c.fillRect(x - 4, y - 0.5, 8, 1)
      }
    }
    for (let j = 0; j < 2; j++) {
      c.save()
      c.translate(j === 0 ? 0.21 * w : 0.83 * w, 0.52 * h)
      c.rotate(j === 0 ? -0.45 : 0.41)
      c.strokeStyle = book.arc
      for (let i = 0; i < 7; i++) {
        c.beginPath()
        c.ellipse(0, 0, 790 + i * 25, 299 + 4 * i, 0.038 * i, 0.92, 5.93)
        c.stroke()
      }
      c.restore()
    }
    // Keep the sky smooth so switching palettes avoids a full-frame pixel readback.
  })
}

function compass(c: Ctx, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  for (let j = 0; j < 3; j++) {
    c.lineWidth = j === 1 ? 2.5 : 1
    c.strokeStyle = '#806649'
    c.beginPath()
    c.arc(0, 0, r * (0.7 + j * 0.09), 0, Math.PI * 2)
    c.stroke()
  }
  for (let i = 0; i < 16; i++) {
    const h = r * (i % 2 ? 0.5 : i % 4 ? 0.755 : 1)
    c.beginPath()
    c.moveTo(-r * 0.086, 0)
    c.lineTo(0, -h)
    c.lineTo(0, 0)
    c.fillStyle = '#143a3c'
    c.fill()
    c.beginPath()
    c.moveTo(r * 0.08, 0)
    c.lineTo(0, -h)
    c.lineTo(0, 0)
    c.fillStyle = '#b99256'
    c.fill()
    c.rotate(Math.PI / 8)
  }
  c.fillStyle = '#7d4528'
  c.beginPath()
  c.arc(0, 0, r * 0.11, 0, 7)
  c.fill()
  c.restore()
}

export function atlas() {
  // The two leaves sample the same print so the lake crosses the gutter cleanly.
  return paper(2304, 1440, (c, w, h) => {
    const r = rand()
    fill(c, fade(c, 0, 0, w, h, ['#a77d4e', '#ebc88c', '#fbdfaa', '#f2d9aa', '#e4ba83']))
    c.save()
    c.translate(w * 0.5, h * 0.475)
    for (let k = 0; k < 2; k++) {
      c.save()
      c.scale(k ? 1 : -1, 1)
      for (let j = 0; j < 79; j++) {
        c.beginPath()
        for (let col = -57; col < 62; col++) {
          const t = col * 0.031,
            rad =
              92 +
              j * 16 +
              59 * Math.sin(5 * t + j * 0.09) +
              24 * Math.sin(14 * t - j * 0.2) +
              16 * Math.cos(21 * t + j * 0.23)
          c.lineTo(Math.cos(t) * rad + 90, Math.sin(t) * rad * 0.85 - 40 + k * 148)
        }
        c.strokeStyle = j % 5 ? '#74593b63' : '#7a522cb0'
        c.lineWidth = j % 5 ? 1.2 : 2.2
        c.stroke()
      }
      c.restore()
    }
    c.restore()
    // Contour washes along the valley.
    for (let i = 0; i < 16; i++) {
      const lake = new Path2D()
      const s = (1 - i / 16) ** 2,
        wr = 420 * s
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 65; j++) {
          const p = (side === 1 ? j : 65 - j) / 65
          const mid = w * 0.498 + Math.sin(14 * p) * 45 + Math.cos(24 * p) * 18
          const width =
            (75 +
              Math.sin(20 * p) * 22 +
              Math.cos(37 * p) * 9 +
              wr +
              205 * (1 - p) +
              140 * Math.exp(-(((p - 0.72) / 0.128) ** 2))) *
            (0.66 + Math.sin(7 * p + side * 2) * 0.27)
          lake.lineTo(mid + side * (width + r() * 6), p * h)
        }
      }
      lake.closePath()
      c.fillStyle =
        i === 15
          ? fade(c, 0, 0, 0, h, ['#123742', '#167c81', '#05999b', '#18bfc0', '#008699'])
          : i < 6
            ? '#5078552a'
            : '#0f59433e'
      c.fill(lake)
      c.strokeStyle = i === 15 ? '#ffebb4' : i % 2 ? '#4767477f' : '#d3c9958a'
      c.lineWidth = i === 15 ? 5 : 2
      c.stroke(lake)
      if (i === 15) {
        c.save()
        c.clip(lake)
        for (let j = 0; j < 380; j++) {
          c.fillStyle = r() > 0.4 ? '#a1f2dfac' : '#00495994'
          c.fillRect(w * 0.5 - 250 + r() * 480, r() * h, 4 + r() * 53, r() * 3)
        }
        c.restore()
      }
    }
    c.lineWidth = 3.2
    c.strokeStyle = '#a1512c'
    c.setLineDash([11, 9])
    c.beginPath()
    c.moveTo(60, 1110)
    c.bezierCurveTo(239, 935, 44, 718, 269, 763)
    c.bezierCurveTo(528, 815, 835, 1490, 1022, 1313)
    c.bezierCurveTo(1254, 1010, 1893, 1471, 2056, 1093)
    c.bezierCurveTo(2260, 701, 1984, 859, 2273, 395)
    c.stroke()
    c.setLineDash([])
    for (const [x, y] of [
      [269, 763],
      [1022, 1313],
      [2056, 1093],
    ]) {
      c.fillStyle = '#a54825'
      c.beginPath()
      c.arc(x, y, 11, 0, 7)
      c.fill()
      c.strokeStyle = '#fbedd1'
      c.stroke()
    }
    compass(c, 178, 1211, 134)
    compass(c, w - 166, 208, 108)
    c.strokeStyle = '#915d2c'
    c.lineWidth = 2
    for (const m of [26, 35]) c.strokeRect(m, m, w - 2 * m, h - 2 * m)
    c.fillStyle = '#2c342c'
    c.font = 'italic 900 58px Inter'
    c.fillText(series, 348, h - 74, 561)
    c.font = '800 32px Manrope'
    c.fillText('N', 160, 1050)
    c.font = '800 28px Manrope'
    c.letterSpacing = '5px'
    c.fillText('JON MICHAEL EVANS', w - 711, h - 74, 538)
    fill(c, fade(c, 0, 0, w, 0, ['#421e033b', '#0000', '#fffaed21', '#0000', '#5020013b']))
    grain(c, 16)
  })
}
