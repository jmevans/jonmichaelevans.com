import * as T from 'three'
import { mount, gild } from './paper'
import { paper } from './prints'

// A printed atlas globe: stylized continents, meridians, brass axis and a paper pedestal.
export function createGlobe(parent: T.Group) {
  const base = mount(parent, 0, 0.1, 0)
  const pedestal = new T.Mesh(new T.CylinderGeometry(1.02, 1.22, 0.16, 48), new T.MeshStandardMaterial({ color: '#806342', metalness: 0.5, roughness: 0.4 }))
  pedestal.position.y = 0.08
  base.add(pedestal)
  const globe = mount(base, 0, 2.22, 0.12)
  globe.rotation.z = -0.24
  const spin = mount(globe)
  const map = paper(1024, 512, (c, w, h) => {
    const sea = c.createLinearGradient(0, 0, w, h)
    sea.addColorStop(0, '#022f48')
    sea.addColorStop(0.6, '#075a68')
    sea.addColorStop(1, '#073946')
    c.fillStyle = sea
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(226,215,171,.20)'
    c.lineWidth = 1.2
    for (let x = 0; x <= w; x += w / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    for (let y = h / 6; y < h; y += h / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    const land = (points: number[][]) => {
      c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))
      c.closePath()
      c.fillStyle = '#c6aa71'
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#f3d49b'
      c.stroke()
    }
    land([[.04,.19],[.13,.11],[.22,.14],[.27,.22],[.24,.31],[.28,.39],[.23,.47],[.19,.44],[.16,.36],[.12,.39],[.09,.33],[.05,.34]])
    land([[.20,.47],[.26,.49],[.30,.57],[.28,.70],[.25,.86],[.22,.96],[.19,.82],[.17,.68]])
    land([[.42,.18],[.48,.13],[.52,.21],[.57,.20],[.62,.12],[.72,.14],[.81,.22],[.91,.18],[.96,.26],[.89,.35],[.82,.35],[.77,.43],[.69,.41],[.65,.52],[.59,.49],[.55,.35],[.49,.37],[.46,.29],[.42,.30]])
    land([[.47,.41],[.54,.39],[.60,.48],[.61,.61],[.56,.80],[.51,.88],[.47,.72],[.43,.59]])
    land([[.78,.68],[.84,.64],[.90,.70],[.91,.81],[.85,.86],[.79,.82]])
    land([[.72,.50],[.75,.55],[.77,.64],[.74,.66],[.71,.58]])
    land([[.94,.47],[.96,.50],[.95,.55],[.93,.53]])
    c.fillStyle = '#f5deac'
    for (const [x,y] of [[.52,.28],[.55,.32],[.74,.53],[.81,.41],[.26,.40],[.85,.79]]) {
      c.beginPath(); c.arc(x*w,y*h,4,0,Math.PI*2); c.fill()
    }
  })
  const sphere = new T.Mesh(new T.SphereGeometry(1.73, 64, 48), new T.MeshStandardMaterial({ map, metalness: 0.1, roughness: 0.82 }))
  spin.add(sphere)
  sphere.castShadow = true
  const latitude = new T.Mesh(new T.TorusGeometry(1.78, 0.013, 8, 96), new T.MeshBasicMaterial({ color: '#e6bd79' }))
  latitude.rotation.x = Math.PI / 2
  globe.add(latitude)
  const meridian = new T.Mesh(new T.TorusGeometry(1.91, 0.018, 8, 112), new T.MeshBasicMaterial({ color: '#ccaa71' }))
  meridian.rotation.y = 0.2
  globe.add(meridian)
  gild(base, [0, 0.15, 0.12], [0, 4.3, 0.12], 0.021, '#d6b273')
  spin.rotation.y = 0.85
  return (elapsed: number) => { spin.rotation.y += elapsed * 0.00016 }
}
