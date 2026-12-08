import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three'
import type { Track } from './roomModel'
import type { RoomFinish } from './roomToon'

export interface WindowRect {
  x: number
  zMin: number
  zMax: number
  yMin: number
  yMax: number
}

/**
 * Shinkai-style window dressing: volumetric god rays, breathing sheer curtains,
 * a glass furin wind chime and a few sill plants.
 */
export function createShinkaiDecor(track: Track, finish: RoomFinish, win: WindowRect, sunFrom: Vector3, sunTo: Vector3) {
  const root = new Group()
  root.name = 'shinkai-decor'
  const winZ = (win.zMin + win.zMax) / 2

  // ---------- God rays ----------
  const rayCanvas = document.createElement('canvas')
  rayCanvas.width = 64
  rayCanvas.height = 256
  const rc = rayCanvas.getContext('2d')!
  const along = rc.createLinearGradient(0, 0, 0, 256)
  along.addColorStop(0, 'rgba(255,248,226,0)')
  along.addColorStop(0.1, 'rgba(255,248,226,0.9)')
  along.addColorStop(0.35, 'rgba(255,240,205,0.55)')
  along.addColorStop(1, 'rgba(255,236,200,0)')
  rc.fillStyle = along
  rc.fillRect(0, 0, 64, 256)
  rc.globalCompositeOperation = 'destination-in'
  const across = rc.createLinearGradient(0, 0, 64, 0)
  across.addColorStop(0, 'rgba(0,0,0,0)')
  across.addColorStop(0.5, 'rgba(0,0,0,1)')
  across.addColorStop(1, 'rgba(0,0,0,0)')
  rc.fillStyle = across
  rc.fillRect(0, 0, 64, 256)
  const rayTex = track(new CanvasTexture(rayCanvas))
  rayTex.colorSpace = SRGBColorSpace

  const rayMat = finish('#FFF4DC', {
    style: 'flat', map: rayTex, transparent: true, depthWrite: false,
    blending: AdditiveBlending, side: DoubleSide, opacity: 0.18,
  })
  const dir = sunTo.clone().sub(sunFrom).normalize()
  const rays: Array<{ mesh: Mesh; origin: Vector3 }> = []
  const beams: Array<[number, number, number, number]> = [
    // z, y, width, length
    [win.zMin + 0.45, win.yMax - 0.22, 0.62, 5.2],
    [winZ - 0.15, win.yMax - 0.52, 0.94, 5.8],
    [win.zMax - 0.4, win.yMax - 0.32, 0.68, 5.0],
    [winZ + 0.35, win.yMin + 0.48, 0.48, 4.2],
  ]
  for (const [z, y, w, len] of beams) {
    const geo = track(new PlaneGeometry(w, len))
    geo.rotateX(-Math.PI / 2)
    geo.translate(0, 0, len / 2)
    const origin = new Vector3(win.x - 0.12, y, z)
    const ray = new Mesh(geo, rayMat)
    ray.position.copy(origin)
    ray.lookAt(origin.clone().add(dir))
    ray.rotateZ(Math.PI * 0.45)
    ray.renderOrder = 5
    ray.userData.noOutline = true
    rays.push({ mesh: ray, origin })
    root.add(ray)
  }

  // ---------- Sheer curtains ----------
  const curtainMat = finish('#EAF3FB', { style: 'flat', transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false })
  const curtainH = win.yMax - win.yMin + 0.55
  const curtains: Array<{ mesh: Mesh, base: Float32Array, phase: number }> = []
  for (const [z, phase] of [[win.zMin - 0.08, 0], [win.zMax + 0.08, 1.7]] as const) {
    const geo = track(new PlaneGeometry(0.62, curtainH, 14, 10))
    const mesh = new Mesh(geo, curtainMat)
    mesh.rotation.y = -Math.PI / 2
    mesh.position.set(win.x - 0.12, (win.yMin + win.yMax) / 2 + 0.05, z)
    mesh.renderOrder = 4
    root.add(mesh)
    curtains.push({ mesh, base: (geo.attributes.position.array as Float32Array).slice(), phase })
  }
  const rod = new Mesh(track(new CylinderGeometry(0.012, 0.012, win.zMax - win.zMin + 1.0, 12)), finish('#E8DCC8'))
  rod.rotation.x = Math.PI / 2
  rod.position.set(win.x - 0.12, win.yMax + 0.32, winZ)
  root.add(rod)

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

  let rayStrength = 1
  let baseRayOpacity = 0.22
  const rayDir = new Vector3()
  const lookTarget = new Vector3()
  return {
    root,
    rayMat,
    curtainMat,
    setDaylight(value: number, rayOpacity = baseRayOpacity) {
      rayStrength = value
      baseRayOpacity = rayOpacity
      rayMat.opacity = baseRayOpacity * value
      for (const { mesh } of rays) mesh.visible = value > 0.05 && baseRayOpacity > 0.03
      curtainMat.opacity = 0.32 + 0.2 * value
    },
    setSunDirection(from: Vector3, to: Vector3) {
      rayDir.copy(to).sub(from).normalize()
      for (const { mesh, origin } of rays) {
        lookTarget.copy(origin).add(rayDir)
        mesh.lookAt(lookTarget)
        mesh.rotateZ(Math.PI * 0.45)
      }
    },
    tick(elapsed: number) {
      const breeze = 0.5 + 0.5 * Math.sin(elapsed * 0.45)
      for (const { mesh, base, phase } of curtains) {
        const pos = mesh.geometry.attributes.position
        const arr = pos.array as Float32Array
        for (let i = 0; i < arr.length; i += 3) {
          const x = base[i], y = base[i + 1]
          const fall = (curtainH / 2 - y) / curtainH // 0 at top, 1 at bottom
          arr[i + 2] = Math.sin(x * 9 + elapsed * 1.3 + phase) * 0.025 * (0.4 + fall) + fall * fall * 0.12 * breeze
        }
        pos.needsUpdate = true
      }
      furin.rotation.z = Math.sin(elapsed * 1.6) * 0.06 * (0.3 + breeze)
      furin.rotation.x = Math.sin(elapsed * 1.1 + 1) * 0.04
      paperPivot.rotation.x = Math.sin(elapsed * 2.3) * 0.35 * (0.3 + breeze)
      rayMat.opacity = baseRayOpacity * rayStrength * (0.86 + 0.14 * Math.sin(elapsed * 0.6))
    },
  }
}
