import { author, chapters, indexFor, loadPrints, motion, name, profile, two } from './content'
import { read, dismiss, reading } from './reader'
import { byId, action } from './controls'
import { updateCompanion } from './chapters/Chapter'
import { mountFooter } from './footer/Footer'
import { mountThemeSwitch } from './theme/ThemeSwitch'
import { compact, setCompactCopy, labelButton } from './hero/CompactSpread'
import { buildScene, type Scene } from './scene'
import { clamp, idle, type Frame } from './motion'

const stage = byId('stage'),
  deck = byId('deck'),
  targets = byId('targets')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const nav = byId('navigation'),
  dots = byId('dots')
const count = chapters.length
const wrap = (i: number) => (i + count) % count
const initial = indexFor(location.hash.slice(1))
let active = Math.max(0, initial)
let scene: Scene | undefined
let onScreen = true
let frame: Frame = idle(active)
let anim: { from: number; to: number; start: number; ms: number } | undefined
let drag: { x: number; y: number; id: number; moving: boolean } | undefined
let skipClick = false
let raf = 0,
  prevTime = 0
let x = 0,
  y = 0,
  targetX = 0,
  targetY = 0,
  hover = ''
const orbit = byId('orbit')
let orbiting = false,
  yaw = 0,
  elevation = 0,
  goalYaw = 0,
  goalElevation = 0
let startYaw = 0,
  startPitch = 0
function shiftView(side: number, up: number) {
  goalYaw = Math.max(-1.132, Math.min(1.132, side))
  goalElevation = Math.max(-0.195, Math.min(0.761, up))
  refresh()
}
function setOrbit(value: boolean) {
  orbiting = value
  targets.inert = value || stage.getAttribute('aria-busy') === 'true'
  stage.classList.toggle('orbiting', value)
  orbit.setAttribute('aria-pressed', String(value))
  orbit.querySelector('span')!.textContent = value ? 'Reset view' : 'Orbit view'
  byId('gesture').querySelector('span')!.textContent = value ? 'Drag to orbit' : 'Drag to turn'
  orbit.title = value ? 'Return to page turning' : 'Orbit view · drag to see the paper layers'
  targetX = targetY = 0
  hover = ''
  shiftView(value ? 0.594 : 0, value ? 0.161 : 0)
}
orbit.onclick = () => {
  if (anim) finish(anim.to === 1)
  setOrbit(!orbiting)
}
const preview = new URLSearchParams(location.search).has('capture')

const currentMode = mountThemeSwitch((mode) => {
  scene?.setMode(mode)
  refresh()
})
mountFooter()
const footerNav = byId('footer-chapters')
const companion = byId('companion')
const topOfBook = () => {
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' })
}
function showContent() {
  companion.focus({ preventScroll: true })
  companion.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' })
}
byId('skip-book').onclick = showContent
byId('to-chapter').onclick = showContent
byId('back-top').onclick = () => {
  byId('name').focus({ preventScroll: true })
  topOfBook()
}

byId('name').textContent = name
byId('count').textContent = two(count)
for (const p of chapters) {
  nav.append(action(p.id, p.label))
  const b = document.createElement('button')
  b.ariaLabel = 'Go to ' + p.label
  b.title = p.label
  b.dataset.to = p.id
  dots.append(b)
}
byId('name').dataset.to = chapters[0].id

function indicate(index: number) {
  for (const list of [nav, dots, footerNav])
    Array.from(list.children).forEach((el, i) => {
      if (i === index) el.setAttribute('aria-current', 'page')
      else el.removeAttribute('aria-current')
    })
  byId('number').textContent = two(index + 1)
}
function busy(value: boolean) {
  stage.setAttribute('aria-busy', String(value))
  deck.hidden = value
  targets.inert = value || orbiting
  targets.hidden = value && !compact.matches
  hover = ''
}
function change(index: number) {
  active = index
  indicate(index)
  const p = chapters[index]
  document.title = p.title + ' · ' + author
  byId('live').textContent = `${p.label}, chapter ${index + 1} of ${count}. ${p.heading}`
  targets.replaceChildren()
  setCompactCopy(p)
  for (const hit of scene?.hits(active) || []) {
    const btn = document.createElement('button')
    btn.className = hit.kind
    labelButton(btn, hit)
    btn.dataset.key = hit.key
    btn.onfocus = () => {
      hover = hit.key
      refresh()
    }
    btn.onblur = () => {
      hover = ''
      refresh()
    }
    targets.append(btn)
  }
  updateCompanion(active)
}
function refresh() {
  if (!raf && scene) raf = requestAnimationFrame(draw)
}
function paint(elapsed: number) {
  if (!scene) return false
  const play = onScreen && !document.hidden && !reduced.matches && !preview && !reading()
  const focused = targets.contains(document.activeElement)
    ? (document.activeElement as HTMLElement).dataset.key
    : undefined
  const animating = scene.paint(frame, x, y, focused || hover, elapsed, yaw, elevation, play)
  if (!targets.hidden)
    scene.hits(active).forEach((hit, i) => {
      const button = targets.children[i] as HTMLElement
      if (button.ariaLabel !== hit.label || button.dataset.to !== hit.to) labelButton(button, hit)
      if (!compact.matches) scene!.position(hit, button)
    })
  return animating
}
function draw(time: number) {
  raf = 0
  const elapsed = Math.max(1, Math.min(100, time - prevTime))
  prevTime = time
  if (anim) {
    if (anim.start === 0) anim.start = time
    const pct = clamp((time - anim.start) / anim.ms)
    frame.progress = anim.from + (anim.to - anim.from) * pct
    if (pct >= 1) finish(anim.to === 1)
  }
  const speed = reduced.matches ? 1 : 1 - Math.exp(-elapsed / 108)
  x += (targetX - x) * speed
  y += (targetY - y) * speed
  const lookSpeed = reduced.matches ? 1 : 1 - Math.exp(-elapsed / (drag?.moving ? 58 : 179))
  yaw += (goalYaw - yaw) * lookSpeed
  elevation += (goalElevation - elevation) * lookSpeed
  const settling = paint(reduced.matches ? 2000 : elapsed)
  if (
    anim ||
    settling ||
    Math.abs(goalYaw - yaw) + Math.abs(goalElevation - elevation) > 0.0006 ||
    Math.abs(x - targetX) + Math.abs(y - targetY) > 0.001
  )
    refresh()
}
function finish(commit = true) {
  const index = commit ? frame.destination : frame.source
  anim = undefined
  frame = idle(index)
  if (index !== active) {
    change(index)
    if (location.hash !== '#' + chapters[index].id) history.pushState(null, '', '#' + chapters[index].id)
  }
  busy(false)
  indicate(index)
  refresh()
}
function run(to: number, ms: number) {
  busy(true)
  if (!scene || reduced.matches || Math.abs(frame.progress - to) < 0.002) {
    finish(to === 1)
    return
  }
  anim = { from: frame.progress, to, ms: Math.max(110, ms * Math.abs(to - frame.progress)), start: 0 }
  refresh()
}
function open() {
  setOrbit(false)
  frame = { ...idle(active), progress: 0 }
  run(1, motion.openMs)
}
function turn(index: number, direction?: number) {
  if (drag?.moving) return
  if (orbiting) setOrbit(false)
  if (anim) finish(anim.to === 1)
  if (index === active) return
  indicate(index)
  frame = {
    source: active,
    destination: index,
    direction: direction ?? Math.sign(index - active),
    mode: 'turn',
    progress: 0,
  }
  run(1, motion.turnMs)
}
// Reading links switch content in place. The site navigation returns to the book.
function changeInPlace(i: number) {
  if (orbiting) setOrbit(false)
  frame = idle(i)
  finish()
}
function focusSection(section: HTMLElement) {
  section.tabIndex = -1
  section.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' })
}
function go(to: string, origin: HTMLElement) {
  if (to.startsWith('menu-')) {
    const container = origin.closest('dialog') ?? companion
    const target = container.querySelector<HTMLElement>(`[data-menu="${CSS.escape(to.slice(5))}"]`)
    if (target) focusSection(target)
    return
  }
  const i = indexFor(to)
  if (i !== -1) {
    if (i === active && (targets.contains(origin) || reading())) {
      const section = companion.querySelector<HTMLElement>('.chapter-section')
      if (section) {
        if (reading()) dismiss()
        focusSection(section)
        return
      }
    }
    const below =
      companion.contains(origin) ||
      (reading() && stage.getBoundingClientRect().bottom <= byId('masthead').offsetHeight)
    if (reading()) dismiss()
    if (below) {
      changeInPlace(i)
      showContent()
    } else {
      if (byId('site-footer').contains(origin))
        (nav.children[i] as HTMLElement).focus({ preventScroll: true })
      topOfBook()
      turn(i)
    }
    return
  }
  if (to === 'profile') {
    window.open(profile, '_blank', 'noopener,noreferrer')
    return
  }
  read(to)
}
function relative(d: number) {
  const source = anim && anim.to === 1 ? frame.destination : active
  turn(wrap(source + d), d)
}
byId('prev').onclick = () => relative(-1)
byId('next').onclick = () => relative(1)
byId('replay').onclick = () => {
  topOfBook()
  finish()
  open()
}
byId('read').onclick = () => {
  finish()
  read(chapters[active].id)
}
document.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLElement>('[data-to]')
  if (link && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
    e.preventDefault()
    go(link.dataset.to!, link)
  }
})
stage.addEventListener(
  'click',
  (e) => {
    if (skipClick && e.detail) {
      e.stopPropagation()
      e.preventDefault()
      skipClick = false
    } else if (anim && e.target === stage.querySelector('canvas')) finish(anim.to === 1)
  },
  true,
)
window.addEventListener('popstate', () => {
  if (reading()) dismiss()
  const to = Math.max(indexFor(location.hash.slice(1)), 0)
  anim = undefined
  frame = idle(active)
  busy(false)
  indicate(active)
  if (window.scrollY > 0 || !scene) changeInPlace(to)
  else turn(to)
})
window.addEventListener('keydown', (e) => {
  if (reading() || e.altKey || e.metaKey || e.ctrlKey || drag) return
  if (
    e.key !== 'Escape' &&
    (stage.getBoundingClientRect().bottom <= byId('masthead').offsetHeight ||
      (e.target instanceof Element && e.target.closest('#companion, #site-footer')))
  )
    return
  if (orbiting) {
    if (e.key === 'ArrowRight') shiftView(goalYaw + 0.15, goalElevation)
    else if (e.key === 'ArrowLeft') shiftView(goalYaw - 0.15, goalElevation)
    else if (e.key === 'ArrowUp') shiftView(goalYaw, goalElevation + 0.11)
    else if (e.key === 'ArrowDown') shiftView(goalYaw, goalElevation - 0.11)
    else if (e.key === 'Escape' || e.key === 'Home') setOrbit(false)
    else return
    e.preventDefault()
    return
  }
  if (e.key === 'ArrowRight') relative(1)
  else if (e.key === 'ArrowLeft') relative(-1)
  else if (e.key === 'Home') turn(0)
  else if (e.key === 'End') turn(count - 1)
  else if (e.key === 'Escape' && anim) finish(anim.to === 1)
  else return
  e.preventDefault()
})
stage.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || byId('view-controls').contains(e.target as Node)) return
  startYaw = goalYaw
  startPitch = goalElevation
  skipClick = false
  if (anim) return
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moving: false }
})
stage.addEventListener('pointermove', (e) => {
  if (!e.isPrimary) return
  const rect = stage.getBoundingClientRect()
  if (!drag) {
    if (orbiting) return
    if (e.pointerType !== 'touch' && !reduced.matches) {
      targetX = (2 * (e.clientX - rect.left)) / rect.width - 1
      targetY = (2 * (e.clientY - rect.top)) / rect.height - 1
    }
    hover = (e.target as HTMLElement).dataset.key || ''
    refresh()
    return
  }
  const dx = e.clientX - drag.x
  if (orbiting) {
    const dy = e.clientY - drag.y
    if (!drag.moving && Math.hypot(dx, dy) < 5) return
    if (!drag.moving) {
      stage.setPointerCapture(drag.id)
      drag.moving = true
      stage.classList.add('dragging')
    }
    shiftView(startYaw - (dx / rect.width) * 2.69, startPitch + (dy / rect.height) * 1.34)
    return
  }
  if (!drag.moving) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return
    drag.moving = true
    stage.setPointerCapture(drag.id)
    stage.classList.add('dragging')
    busy(true)
  }
  const d = dx < 0 ? 1 : -1
  frame = {
    source: active,
    destination: wrap(active + d),
    progress: clamp(Math.abs(dx) / (rect.width * 0.54)),
    direction: d,
    mode: 'turn',
  }
  if (!reduced.matches) refresh()
})
function release(e: PointerEvent, cancel = false) {
  if (!drag || drag.id !== e.pointerId) return
  const moving = drag.moving
  drag = undefined
  if (!moving) return
  stage.classList.remove('dragging')
  if (orbiting) return
  skipClick = true
  const commit = !cancel && frame.progress >= motion.dragThreshold
  indicate(commit ? frame.destination : active)
  run(commit ? 1 : 0, commit ? motion.turnMs * 0.82 : motion.turnMs * 0.61)
}
stage.addEventListener('pointerup', (e) => release(e))
stage.addEventListener('pointercancel', (e) => release(e, true))
stage.addEventListener('pointerleave', () => {
  hover = ''
  targetX = targetY = 0
  if (!drag?.moving) drag = undefined
  refresh()
})
function fallback() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  scene = undefined
  anim = undefined
  document.body.classList.add('no-3d')
  change(active)
  busy(false)
}
async function start() {
  change(active)
  busy(true)
  const canvas = stage.querySelector('canvas')!
  try {
    if (!canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' }))
      return fallback()
    await loadPrints()
    scene = buildScene(stage, canvas, currentMode())
    change(active)
    const observer = new ResizeObserver(() => {
      scene?.resize()
      refresh()
    })
    observer.observe(stage)
    observer.observe(canvas)
    compact.addEventListener('change', () => {
      setCompactCopy(chapters[active])
      targets.hidden = stage.getAttribute('aria-busy') === 'true' && !compact.matches
      scene?.hits(active).forEach((hit, i) => labelButton(targets.children[i] as HTMLElement, hit))
      scene?.resize()
      refresh()
    })
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) refresh()
    })
    visibility.observe(canvas)
    document.querySelector('dialog')!.addEventListener('close', refresh)
    canvas.addEventListener('webglcontextlost', fallback)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh()
    })
    reduced.addEventListener('change', () => {
      targetX = targetY = 0
      if (anim) finish()
      refresh()
    })
    if (preview) {
      Object.assign(window, {
        seekBook: (f: Frame, pan = 0, tilt = 0, side = 0, up = 0) => {
          if ((Math.abs(side) > 0.00001 || Math.abs(up) > 0.00001) !== orbiting) setOrbit(!orbiting)
          yaw = goalYaw = side
          elevation = goalElevation = up
          if (raf) cancelAnimationFrame(raf)
          raf = 0
          anim = undefined
          frame = f
          x = targetX = pan
          y = targetY = tilt
          const i = f.progress < 0.5 ? f.source : f.destination
          if (i !== active) change(i)
          busy(f.progress < 1)
          paint(2000)
        },
      })
    }
    if (initial < 0 && !preview && !reduced.matches) open()
    else finish()
    paint(1000)
  } catch (e) {
    console.error(e)
    fallback()
  } finally {
    byId('loading').hidden = true
  }
}
start()
