import {
  CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, PlaneGeometry, SphereGeometry,
} from 'three'
import { textileTexture } from './textilePatterns'
import type { Track, WindowRect } from './roomModel'
import type { RoomFinish } from './roomToon'

export function createShinkaiDecor(track: Track, finish: RoomFinish, win: WindowRect) {
  const root = new Group()
  root.name = 'shinkai-decor'
  const winZ = (win.zMin + win.zMax) / 2

  // ---------- Furin wind chime ----------
  const furin = new Group()
  // Hang in front of the curtain rail. Local X now runs along the window.
  furin.position.set(win.x - 0.38, win.yMax + 0.21, winZ + 0.58)
  const hook = new Mesh(track(new CylinderGeometry(0.009, 0.009, 0.14, 10)), finish('#B87539'))
  hook.rotation.z = Math.PI / 2
  hook.position.copy(furin.position)
  hook.position.x += 0.065
  root.add(hook)
  furin.rotation.order = 'YXZ'
  furin.rotation.y = -Math.PI / 2
  const cord = finish('#B53227')
  const string = new Mesh(track(new CylinderGeometry(0.0032, 0.0032, 0.23, 6)), cord)
  string.position.y = -0.115
  const glass = track(textileTexture(384, 192, 4, ctx => {
    ctx.fillStyle = '#B5E9F6'
    ctx.fillRect(0, 0, 384, 192)
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#ED5036' : '#FEF2B4'
      ctx.beginPath()
      ctx.arc(28 + i * 55, i % 2 ? 130 : 98, i % 2 ? 21 : 11, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(161, 69, 9, 28, 0.42, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#4F8499'
    ctx.fillRect(0, 180, 384, 12)
  }))
  const bell = new Mesh(track(new SphereGeometry(0.082, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    finish('#FFFFFF', { map: glass, side: DoubleSide, transparent: true, opacity: 0.82, style: 'flat' }))
  bell.position.y = -0.30
  bell.renderOrder = 5
  bell.userData.noOutline = true
  const tongue = new Group()
  tongue.position.y = -0.26
  const thread = new Mesh(track(new CylinderGeometry(0.003, 0.003, 0.18, 6)), cord)
  thread.position.y = -0.09
  const bead = new Mesh(track(new SphereGeometry(0.019, 12, 8)), cord)
  bead.position.y = -0.099
  const paperPivot = new Group()
  paperPivot.position.y = -0.18
  const tag = track(textileTexture(96, 256, 4, ctx => {
    ctx.fillStyle = '#FFF2CA'
    ctx.fillRect(0, 0, 96, 256)
    ctx.strokeStyle = '#CD4437'
    ctx.lineWidth = 5
    ctx.strokeRect(6, 6, 84, 244)
    ctx.fillStyle = '#DA4836'
    ctx.font = 'bold 57px serif'
    ctx.fillText('夏', 19, 105)
    ctx.fillText('風', 19, 180)
  }))
  const paper = new Mesh(track(new PlaneGeometry(0.076, 0.202)), finish('#FFFFFF', { map: tag, style: 'flat', side: DoubleSide }))
  paper.position.y = -0.101
  paperPivot.add(paper)
  tongue.add(thread, bead, paperPivot)
  furin.add(string, bell, tongue)
  furin.traverse(n => { n.castShadow = false })
  root.add(furin)

  // ---------- Sill plants ----------
  const potMat = finish('#F2EEE6')
  const leafMats = [finish('#8CCB6E'), finish('#6DB36A'), finish('#A6D97E')]
  const leafGeo = track(new IcosahedronGeometry(1, 1))
  const potGeo = track(new CylinderGeometry(0.07, 0.055, 0.13, 20))
  for (const [z, s] of [[win.zMin + 0.28, 1], [winZ + 0.42, 0.8], [win.zMax - 0.22, 1.15]] as const) {
    const plant = new Group()
    plant.position.set(win.x - 0.07, win.yMin + 0.03, z)
    plant.scale.setScalar(s)
    const pot = new Mesh(potGeo, potMat)
    pot.position.y = 0.065
    plant.add(pot)
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + z
      const leaf = new Mesh(leafGeo, leafMats[i % 3])
      leaf.scale.set(0.05, 0.035 + (i % 2) * 0.01, 0.05)
      leaf.position.set(Math.cos(a) * 0.045, 0.16 + (i % 3) * 0.045, Math.sin(a) * 0.045)
      plant.add(leaf)
    }
    root.add(plant)
  }

  return {
    root,
    tick(elapsed: number, wind: number, swing: number) {
      furin.rotation.z = 0.09 * wind * Math.sin(elapsed * 1.8) - 0.12 * swing
      furin.rotation.x = 0.09 * wind
      tongue.rotation.z = 0.78 * swing + 0.16 * wind
      paperPivot.rotation.z = 0.43 * wind * Math.sin(elapsed * 3.5) + 0.32 * wind
      paperPivot.rotation.y = Math.sin(elapsed * 2.3) * wind * 0.72
    },
  }
}
