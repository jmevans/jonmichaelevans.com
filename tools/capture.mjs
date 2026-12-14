// Drive the same scene functions as the pointer and keyboard controls.
// Capture the live canvas together with the DOM navigation at a fixed frame rate.
import { launch, url } from './browser.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
const { motion } = JSON.parse(readFileSync('content/book.json', 'utf8'))
const browser = await launch()
const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true })
const isTour = process.argv.includes('--tour')
const fps = isTour ? 30 : 24
let total = 0
try {
  await p.goto(url + '?capture', { timeout: 120000 })
  await p.waitForFunction(() => typeof window.seekBook === 'function', null, { timeout: 120000 })
  const encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'fast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      process.argv.slice(2).find((arg) => !arg.startsWith('--')) ||
        (isTour ? 'dist/tour.mp4' : 'dist/demo.mp4'),
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const completed = once(encoder, 'close')
  const push = async (data) => {
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    total++
  }
  async function take(frame, side = 0, up = 0, hold = 0) {
    await p.evaluate(([f, s, u]) => window.seekBook(f, 0, 0, s, u), [frame, side, up])
    const snap = await p.screenshot({ type: 'jpeg', quality: 96 })
    for (let i = 0; i <= hold; i++) await push(snap)
  }
  async function segment(from, to, ms, hold = 0) {
    const n = Math.round((fps * ms) / 1000)
    for (let i = 0; i <= n; i++) {
      await take(
        {
          source: from,
          destination: to,
          mode: from === to ? 'open' : 'turn',
          direction: to >= from ? 1 : -1,
          progress: i / n,
        },
        0,
        0,
        i === n ? hold : from === 0 && to === 0 && i === 0 ? 10 : 0,
      )
    }
    console.log(total + ' frames encoded')
  }
  if (isTour) {
    // Record actual document scrolling with the masthead pinned above the reader.
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images, (img) => img.decode()))
    })
    const offsets = await p.evaluate(() => {
      const main = document.querySelector('#companion')
      const inset = document.querySelector('#masthead').offsetHeight
      const first = main.querySelector('.chapter-section')
      return [
        0,
        main.offsetTop - inset,
        main.offsetTop + first.offsetTop - inset + 20,
        document.documentElement.scrollHeight - innerHeight,
      ]
    })
    const pause = [1.85, 1.6, 1.6, 1.85]
    const seconds = [0, 1.8, 1.8, 2.15]
    for (let step = 0; step < offsets.length; step++) {
      const start = offsets[step - 1] || 0
      const distance = offsets[step] - start
      const frames = Math.max(1, Math.round(fps * seconds[step]))
      for (let i = 1; i <= frames; i++) {
        const t = i / frames
        const y = Math.round(start + distance * (0.5 - 0.5 * Math.cos(t * Math.PI)))
        await p.evaluate((y) => window.scrollTo(0, y), y)
        const snap = await p.screenshot({ type: 'jpeg', quality: 96 })
        await push(snap)
        if (i === frames) for (let j = 0; j < Math.round(pause[step] * fps); j++) await push(snap)
      }
      // Alternate the real control at each stop for a direct comparison.
      // Clicking its visible coordinates avoids Playwright centering the sticky header.
      const sw = await p.locator('#theme-switch').boundingBox()
      await p.mouse.click(sw.x + sw.width / 2, sw.y + sw.height / 2)
      await p.mouse.move(0, 0)
      if (Math.abs((await p.evaluate(() => scrollY)) - offsets[step]) > 1)
        throw Error('Theme switch moved the reading position')
      await p.evaluate(async () => {
        await Promise.all(
          document.getAnimations().map((animation) => animation.finished.catch(() => {})),
        )
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      })
      const other = await p.screenshot({ type: 'jpeg', quality: 96 })
      for (let j = 0; j < Math.round(pause[step] * fps); j++) await push(other)
      console.log('Scroll position ' + offsets[step] + ' / ' + total + ' frames')
    }
  } else {
    await segment(0, 0, motion.openMs, 23)
    const open = { source: 0, destination: 0, mode: 'open', direction: 1, progress: 1 }
    const orbitFrames = 100
    for (let i = 1; i <= orbitFrames; i++) {
      const t = i / orbitFrames
      const theta = Math.sin(Math.PI * t) ** 2
      await take(open, 0.777 * theta, 0.248 * theta, i === orbitFrames ? 10 : 0)
    }
    console.log(total + ' frames encoded')
    await segment(0, 1, motion.turnMs, 27)
    await segment(1, 0, motion.turnMs, 26)
  }
  encoder.stdin.end()
  const [code] = await completed
  if (code !== 0) throw Error('ffmpeg exited with code ' + code)
} finally {
  await browser.close()
}
