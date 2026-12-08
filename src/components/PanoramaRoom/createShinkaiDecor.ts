import {
  CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, PlaneGeometry, SphereGeometry,
} from 'three'
import type { Track, WindowRect } from './roomModel'
import type { RoomFinish } from './roomToon'

export function createShinkaiDecor(track: Track, finish: RoomFinish, win: WindowRect) {
  const root = new Group()
  root.name = 'shinkai-decor'
  const winZ = (win.zMin + win.zMax) / 2

  // ---------- Furin wind chime ----------
  const furin = new Group()
  furin.position.set(win.x - 0.2, win.yMax + 0.3, winZ + 0.55)
  const string = new Mesh(track(new CylinderGeometry(0.0025, 0.0025, 0.16, 6)), finish('#C94F4F'))
  string.position.y = -0.08
  const bellGeo = track(new SphereGeometry(0.055, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.62))
  const bell = new Mesh(bellGeo, finish('#BFE3F2', { side: DoubleSide }))
  bell.position.y = -0.2
  const swirl = new Mesh(track(new SphereGeometry(0.0565, 24, 4, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.08)), finish('#E86A6A', { side: DoubleSide }))
  swirl.position.y = -0.2
  swirl.userData.noOutline = true
  const tongue = new Mesh(track(new CylinderGeometry(0.0018, 0.0018, 0.12, 4)), finish('#C94F4F'))
  tongue.position.y = -0.26
  const paper = new Mesh(track(new PlaneGeometry(0.05, 0.15)), finish('#FFF6E4', { style: 'flat', side: DoubleSide }))
  paper.position.y = -0.38
  const paperPivot = new Group()
  paperPivot.position.y = -0.31
  paper.position.y = -0.075
  paperPivot.add(paper)
  tongue.add(paperPivot)
  paperPivot.position.y = -0.06
  furin.add(string, bell, swirl, tongue)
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
    tick(elapsed: number) {
      const breeze = 0.5 + 0.5 * Math.sin(elapsed * 0.45)
      furin.rotation.z = Math.sin(elapsed * 1.6) * 0.06 * (0.3 + breeze)
      furin.rotation.x = Math.sin(elapsed * 1.1 + 1) * 0.04
      paperPivot.rotation.x = Math.sin(elapsed * 2.3) * 0.35 * (0.3 + breeze)
    },
  }
}
