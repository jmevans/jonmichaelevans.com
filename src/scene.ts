import * as T from 'three'
import type { Mode } from './theme/preferences'
import { BookPalette } from './theme/BookPalette'
import { motion } from './content'
import { landscape } from './landscape'
import { sky } from './atlas'
import { binding, turningLeaf } from './binding'
import { mount } from './paper'
import { createSpread, type Hit } from './spread'
import { sample, type Frame } from './motion'

export function buildScene(stage: HTMLElement, canvas: HTMLCanvasElement, mode: Mode) {
  const palette = new BookPalette(mode)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'low-power',
  })
  renderer.outputColorSpace = T.SRGBColorSpace
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 65)
  const scene = new T.Scene()
  scene.background = sky(palette)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(new T.HemisphereLight(0xfff6ea, 0xa3b6c6, 1.47))
  const key = new T.DirectionalLight(0xffeddb, 2.82)
  key.position.set(4.2, 9.83, -4.79)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.4, far: 26 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.022
  key.shadow.bias = -0.0004
  key.shadow.radius = 2
  scene.add(key)
  const rim = new T.DirectionalLight(0x89e1ff, 1.06)
  rim.position.set(-4, 4, 5)
  scene.add(rim)
  const bind = mount(scene)
  const shell = binding(bind, palette)
  const hills = landscape(bind)
  const leaf = turningLeaf(bind, palette)
  const spreads = new Map<number, ReturnType<typeof createSpread> & { inks: BookPalette }>()
  function getSpread(index: number) {
    if (!spreads.has(index)) {
      const inks = new BookPalette(palette.current)
      const spread = createSpread(bind, index, inks)
      spread.root.traverse((o) => {
        if (o instanceof T.Mesh && o.geometry instanceof T.BoxGeometry) o.castShadow = true
      })
      spreads.set(index, { ...spread, inks })
    }
    const spread = spreads.get(index)!
    spread.inks.setMode(palette.current)
    return spread
  }
  let w = 0,
    h = 0
  function resize() {
    w = stage.clientWidth
    h = canvas.clientHeight
    renderer.setPixelRatio(
      Math.min(Math.max(window.devicePixelRatio || 1, 1.21), 2.25, Math.sqrt(4e6 / (w * h))),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
  }
  resize()
  function screen(root: T.Object3D, x: number, y: number, z: number) {
    const v = new T.Vector3(x, y, z)
    root.localToWorld(v)
    v.project(camera)
    return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2 }
  }
  function paint(
    frame: Frame,
    x: number,
    y: number,
    hover: string,
    elapsed: number,
    orbitX = 0,
    orbitY = 0,
    play = false,
  ) {
    const { angle, arrival, rise, overhead, leaf: phase, vista } = sample(frame)
    const spread = getSpread(arrival)
    let settling = false
    for (const current of spreads.values()) {
      current.root.visible = current === spread
      for (const hit of current.hits) {
        const target = current === spread && hit.key === hover ? 1 : 0
        hit.lift += (target - hit.lift) * (1 - Math.exp(-elapsed / 71))
        if (Math.abs(target - hit.lift) > 0.005) settling = true
        else hit.lift = target
      }
    }
    const compact = stage.classList.contains('compact')
    spread.fold(rise, compact)
    const looping = play && rise > 0.99 && spread.tick(elapsed, hover)
    shell(angle)
    hills(rise, compact)
    leaf(phase, frame)
    const radius = 25.4
    const pitch = 0.244 + overhead * 0.757 + vista * 0.083 - y * motion.parallax * 0.443 + orbitY
    const yaw = -0.333 * overhead + x * motion.parallax + orbitX - 0.132 * vista
    const lift = Math.sin(angle * Math.PI)
    const centerY =
      1.846 -
      0.97 * overhead +
      0.914 * vista +
      0.64 * lift +
      0.11 * rise -
      0.59 * Math.abs(Math.sin(orbitX))
    camera.position.set(
      radius * Math.sin(yaw) * Math.cos(pitch),
      centerY + radius * Math.sin(pitch),
      radius * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(0, centerY, 0)
    const orbitPad = Math.abs(orbitX) * 1.26 + Math.abs(orbitY) * 2.11
    const viewHeight = Math.max(
      6.88 + overhead * 3.97 + vista * 1.25 + orbitPad + 1.945 * lift,
      (14.32 + 2 * orbitPad) / camera.aspect,
    )
    // Fit the actual board corners and the high points of both ridges. When
    // looking around, center the projected book rather than its spine.
    camera.updateMatrixWorld()
    let low = 0,
      high = 0,
      ext = 0
    const fit = (a: number, b: number, c: number) => {
      const point = new T.Vector3(a, b, c).applyMatrix4(camera.matrixWorldInverse)
      const factor = radius / -point.z
      low = Math.min(low, point.y * factor)
      high = Math.max(high, point.y * factor)
      ext = Math.max(ext, Math.abs(point.x) * factor)
    }
    const theta = Math.PI * (1 - angle),
      center = bind.position.x
    for (const z of [-3.83, 3.83]) {
      fit(center + 5.99, 0, z)
      fit(center, 0, z)
      fit(
        center - 5.99 * Math.cos(theta) + 0.58 * Math.sin(theta),
        0.58 + 5.99 * Math.sin(theta) - 0.58 * Math.cos(theta),
        z,
      )
      fit(center - 5.99 * Math.cos(theta), 0.58 + 5.99 * Math.sin(theta), z)
    }
    fit(center + 1.481, -0.17, 4.123)
    const show = Math.max(0, Math.min(1, (rise - 0.031) * 3.2))
    fit(center + 3.02, 0.5 + 4.41 * show, -3.28)
    fit(center - 0.9, 0.5 + 4.28 * show, -2.89)
    for (const side of [-1, 1]) fit(center + side * 4.36, 0.54 + 4.48 * show, 0.44)
    const pad = Math.min(1, Math.abs(orbitX) * 3 + Math.abs(orbitY) * 4)
    const extent = Math.max(viewHeight, (high - low) * 1.063, (2.077 * ext) / camera.aspect)
    const mid = Math.min(low + 0.481 * extent, Math.max(high - 0.481 * extent, (low + high) * pad * 0.5))
    camera.fov = (2 * Math.atan(extent / (2 * radius)) * 180) / Math.PI
    camera.setViewOffset(w, h, 0, (-mid * h) / extent, w, h)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return settling || looping
  }
  function position(hit: Hit, el: HTMLElement) {
    const [a, b, c, d] = hit.bounds
    const u = hit.kind === 'tile' ? 0.272 : 0
    const corners = [
      [a + u, d],
      [c, d],
      [c - u, b],
      [a, b],
    ].map(([px, py]) => screen(hit.root, px, py, 0.021))
    const xs = corners.map((p) => p.x),
      ys = corners.map((p) => p.y)
    const left = Math.min(...xs),
      top = Math.min(...ys)
    el.style.transform = `translate3d(${left}px,${top}px,0)`
    el.style.width = Math.max(...xs) - left + 'px'
    el.style.height = Math.max(...ys) - top + 'px'
    el.style.clipPath = 'polygon(' + corners.map((p) => `${p.x - left}px ${p.y - top}px`).join(',') + ')'
  }
  return {
    setMode: (mode: Mode) => palette.setMode(mode),
    paint,
    resize,
    position,
    hits: (index: number) => getSpread(index).hits,
  }
}
export type Scene = ReturnType<typeof buildScene>
