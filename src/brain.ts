import * as T from 'three'
import { mount, sheet, shade } from './paper'
import { paper } from './prints'

export function createBrainCutout(parent: T.Group) {
  const group = mount(parent)
  const texture = paper(900, 900, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    c.shadowColor = 'rgba(1,206,221,.55)'; c.shadowBlur = 38
    c.fillStyle = '#dfb39e'; c.strokeStyle = '#f3d4bc'; c.lineWidth = 15
    c.beginPath(); c.moveTo(450, 725)
    c.bezierCurveTo(300, 770, 185, 660, 207, 545)
    c.bezierCurveTo(117, 475, 172, 335, 246, 320)
    c.bezierCurveTo(254, 205, 358, 159, 444, 195)
    c.bezierCurveTo(530, 156, 638, 207, 650, 299)
    c.bezierCurveTo(763, 333, 783, 469, 693, 541)
    c.bezierCurveTo(714, 679, 579, 768, 450, 725)
    c.closePath(); c.fill(); c.stroke(); c.shadowBlur=0
    c.strokeStyle='#a26167'; c.lineWidth=11; c.lineCap='round'
    const folds = [
      [[445,210],[415,300],[455,385],[426,473],[449,700]],
      [[278,315],[335,360],[293,450],[355,516],[312,627]],
      [[623,302],[556,357],[602,442],[536,506],[594,634]],
      [[236,489],[303,495],[348,446],[387,530],[345,608]],
      [[673,495],[606,480],[568,558],[507,533],[534,670]],
    ]
    for (const points of folds) { c.beginPath(); points.forEach(([x,y],i)=> i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke() }
    c.fillStyle='#0b626d'; c.fillRect(427,715,46,105)
    c.strokeStyle='#e6bd80'; c.lineWidth=5
    for (const [x,y] of [[155,250],[760,270],[130,690],[753,680]]) {
      c.beginPath(); c.arc(x,y,9,0,Math.PI*2); c.stroke()
      c.beginPath(); c.moveTo(x,y); c.lineTo(x<450?252:648,y<450?330:598); c.stroke()
    }
  })
  for (const [z, scale, opacity] of [[-0.17, 1.035, .32],[0,1,.64],[0.16,.965,1]] as const) {
    const material = new T.MeshBasicMaterial({ map: texture, transparent: true, opacity, side: T.DoubleSide, depthWrite:false, alphaTest:0.04 })
    const plane = sheet(group, 0, 2.12, z, 3.6*scale, 3.9*scale, material)
    plane.castShadow = z === 0.16
  }
  shade(group,0,.14,-.08,3.2,.72)
}
