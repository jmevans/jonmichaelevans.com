import * as T from 'three'
import { mount, sheet, shade } from './paper'
import { paper } from './prints'

export function createSurfCutout(parent: T.Group) {
  const group = mount(parent)
  const wave = paper(800, 920, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    const sea = c.createLinearGradient(0, 250, 0, h)
    sea.addColorStop(0, '#05cbd6')
    sea.addColorStop(0.46, '#087d91')
    sea.addColorStop(1, '#063d60')
    c.fillStyle = sea
    c.beginPath()
    c.moveTo(18, 900)
    c.bezierCurveTo(35, 450, 125, 250, 390, 305)
    c.bezierCurveTo(605, 345, 610, 145, 740, 75)
    c.bezierCurveTo(687, 345, 790, 530, 796, 900)
    c.closePath(); c.fill()
    c.strokeStyle = '#d5f8ef'; c.lineWidth = 21
    c.beginPath(); c.moveTo(42, 855); c.bezierCurveTo(88, 400, 167, 258, 387, 305); c.bezierCurveTo(608, 353, 602, 145, 740, 75); c.stroke()
    c.strokeStyle = 'rgba(215,252,247,.7)'; c.lineWidth = 7
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.moveTo(60+i*79, 755+i*17); c.quadraticCurveTo(220+i*76, 695+i*12, 420+i*48, 800+i*11); c.stroke()
    }
  })
  sheet(group, 0, 2.14, 0, 3.55, 4.18, new T.MeshBasicMaterial({ map: wave, transparent: true, side: T.DoubleSide, depthWrite: false, alphaTest: 0.08 }))
  const surfer = paper(640, 800, (c) => {
    c.clearRect(0, 0, 640, 800)
    c.fillStyle = '#162f37'; c.strokeStyle = '#f0c58d'; c.lineWidth = 8
    const limb = (a:number,b:number,x:number,y:number,width:number) => { c.beginPath(); c.moveTo(a,b); c.lineTo(x,y); c.lineWidth=width; c.strokeStyle='#10272c'; c.lineCap='round'; c.stroke() }
    c.beginPath(); c.ellipse(342, 185, 47, 50, -.25, 0, Math.PI*2); c.fill()
    c.beginPath(); c.moveTo(292,245); c.lineTo(397,230); c.lineTo(385,425); c.lineTo(321,464); c.closePath(); c.fill()
    limb(310,280,170,370,25); limb(390,270,505,370,24)
    limb(348,427,223,575,37); limb(380,420,473,538,38)
    limb(223,575,123,592,21); limb(473,538,554,602,21)
    c.fillStyle='#f0c58d'; c.beginPath(); c.ellipse(320, 193, 42, 44, -.2,0,Math.PI*2); c.fill()
    c.fillStyle='#092a3c'; c.beginPath(); c.ellipse(344,632,255,20,-.13,0,Math.PI*2); c.fill()
    c.strokeStyle='#f6db9b'; c.lineWidth=6; c.stroke()
  })
  sheet(group, 0.22, 2.17, 0.2, 3.15, 3.95, new T.MeshBasicMaterial({ map: surfer, transparent: true, side: T.DoubleSide, depthWrite: false, alphaTest: 0.08 }))
  shade(group, 0, 0.16, -0.1, 3.1, 0.66)
}
