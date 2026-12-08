import {
  BoxGeometry, CatmullRomCurve3, Group, LatheGeometry, MeshToonMaterial, Object3D,
  PointLight, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Texture,
} from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import { readingSeat, roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

type Finish = MeshToonMaterial

export function createFurniture(track: Track, finish: RoomFinish, globeMap: Texture, _maxAnisotropy = 8) {
  const root = new Group()
  const { group, mesh, box, rounded, rod, oval, cylinder } = roomModel(track, finish)
  const wood = finish(roomPalette.wood)
  const brass = finish(roomPalette.brass)
  const terra = finish('#C27E66')
  const oat = finish('#F2DDB4')
  const upholstery = finish(roomPalette.upholstery)

  function curve(parent: Object3D, points: XYZ[], radius: number, material: Finish) {
    const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    return mesh(parent, track(new TubeGeometry(path, Math.max(8, points.length * 3), radius, 6, false)), material, [0, 0, 0])
  }

  function ring(parent: Object3D, r: number, thickness: number, at: XYZ, material: Finish) {
    return mesh(parent, track(new TorusGeometry(r, thickness, 8, 48)), material, at)
  }

  function foot(parent: Object3D, lower: XYZ, upper: XYZ, baseR: number, topR: number, material: Finish) {
    const a = new Vector3(...lower)
    const b = new Vector3(...upper)
    const leg = cylinder(parent, topR, baseR, a.distanceTo(b), [0, 0, 0], material)
    leg.position.addVectors(a, b).multiplyScalar(0.5)
    leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
  }

  function makeChair() {
    const chair = group(root, [2.12, 0, -0.37], 1.25)
    for (const x of [-0.195, 0.195]) {
      for (const z of [-0.17, 0.17]) {
        foot(chair, [x * 1.12, 0, z * 1.12], [x, 0.44, z], 0.018, 0.029, wood)
      }
      rod(chair, [x, 0.415, -0.17], [x, 0.9, -0.27], 0.026, wood)
      rod(chair, [x, 0.19, -0.19], [x, 0.19, 0.19], 0.013, wood)
    }
    box(chair, [0.49, 0.049, 0.45], [0, 0.435, 0], wood, 0.022)
    box(chair, [0.48, 0.09, 0.44], [0, 0.485, 0.012], upholstery, 0.041)

    const backGeo = track(rounded([0.48, 0.275, 0.078], 0.036).clone())
    const verts = backGeo.getAttribute('position')
    for (let i = 0; i < verts.count; i++) {
      verts.setZ(i, verts.getZ(i) + 0.052 * (verts.getX(i) / 0.24) ** 2)
    }
    backGeo.computeVertexNormals()
    const back = mesh(chair, backGeo, upholstery, [0, 0.815, -0.245])
    back.rotation.x = -0.15
  }

  function makeSofa() {
    const sofa = group(root, [0, 0, -3.13])
    const armPaint = finish(roomPalette.upholstery, { style: 'glint' })
    for (const x of [-1.04, 1.04]) for (const z of [-0.31, 0.31]) {
      foot(sofa, [x * 1.02, 0, z * 1.04], [x, 0.115, z], 0.032, 0.046, wood)
    }
    box(sofa, [2.44, 0.25, 0.89], [0, 0.224, 0], upholstery, 0.116)
    box(sofa, [2.22, 0.052, 0.75], [0, 0.12, 0], wood, 0.023)
    box(sofa, [2.15, 0.45, 0.16], [0, 0.55, -0.33], upholstery, 0.072)
    for (const x of [-0.52, 0.52]) {
      box(sofa, [1.008, 0.24, 0.78], [x, 0.397, 0.05], upholstery, 0.115)
      const back = box(sofa, [1.018, 0.46, 0.295], [x, 0.605, -0.251], upholstery, 0.139)
      back.rotation.x = -0.12
    }
    for (const x of [-1.17, 1.17]) {
      box(sofa, [0.32, 0.425, 0.9], [x, 0.428, 0.014], armPaint, 0.15)
    }

    // Pinch each corner into the piped edge, leaving a fuller central face.
    const pillowGeo = track(new SphereGeometry(1, 32, 24))
    const points = pillowGeo.getAttribute('position')
    const squircle = (v: number, exponent: number) => Math.sign(v) * Math.abs(v) ** exponent
    for (let i = 0; i < points.count; i++) {
      const x = squircle(points.getX(i), 0.73)
      const y = squircle(points.getY(i), 0.73)
      const z = squircle(points.getZ(i), 0.85) * (1 - 0.7 * Math.abs(x * y))
      points.setXYZ(i, x * (1 - 0.08 * y * y), y * (1 - 0.07 * x * x), z)
    }
    pillowGeo.computeVertexNormals()
    const cushion = mesh(sofa, pillowGeo, oat, [-0.76, 0.585, 0.015])
    cushion.scale.set(0.236, 0.169, 0.126)
    cushion.rotation.set(-0.21, 0.16, 0.20)
  }

  function makeFloorLamp() {
    const lamp = group(root, [-3.22, 0, 0.93])
    cylinder(lamp, 0.195, 0.213, 0.045, [0, 0.023, 0], wood)
    cylinder(lamp, 0.12, 0.138, 0.021, [0, 0.055, 0], brass)
    cylinder(lamp, 0.019, 0.028, 1.27, [0, 0.700, 0], wood)
    cylinder(lamp, 0.021, 0.023, 0.15, [0, 1.36, 0], brass)
    const shadeMat = finish('#F4D9A9', { style: 'glint' })
    const shadeProfile = [
      [0, -0.126], [0.246, -0.126], [0.276, -0.121], [0.295, -0.105],
      [0.296, -0.085], [0.279, -0.014], [0.247, 0.066], [0.212, 0.119],
      [0.184, 0.132], [0.161, 0.136], [0, 0.136],
    ].map(([radius, height]) => new Vector2(radius, height))
    const shade = track(new LatheGeometry(shadeProfile, 40))
    mesh(lamp, shade, shadeMat, [0, 1.49, 0])
    ring(lamp, 0.281, 0.008, [0, 1.378, 0], oat).rotation.x = Math.PI / 2
    rod(lamp, [0.105, 1.43, 0], [0.105, 1.26, 0], 0.0035, brass)
    oval(lamp, [0.013, 0.022, 0.013], [0.105, 1.253, 0], wood)
    const light = track(new PointLight('#FFC589', 0.45, 3.8, 1.65))
    light.position.set(0, 1.34, 0.12)
    lamp.add(light)
    return { lamp, light }
  }

  function makeCredenza() {
    const cabinet = group(root, [0, 0, 3.32], Math.PI)
    for (const x of [-1.01, 1.01]) for (const z of [-0.174, 0.174]) {
      foot(cabinet, [x * 1.065, 0, z * 1.24], [x, 0.244, z], 0.021, 0.038, wood)
    }
    box(cabinet, [2.15, 0.07, 0.372], [0, 0.222, 0], wood)
    box(cabinet, [2.47, 0.465, 0.478], [0, 0.487, -0.018], wood, 0.029)
    for (const y of [0.264, 0.721]) box(cabinet, [2.50, 0.034, 0.538], [0, y, 0], wood, 0.015)
    for (const x of [-1.224, 1.224]) box(cabinet, [0.045, 0.461, 0.528], [x, 0.491, 0], wood)
    for (const x of [-0.793, 0.012]) {
      box(cabinet, [0.787, 0.405, 0.025], [x, 0.491, 0.223], wood)
      box(cabinet, [0.023, 0.113, 0.022], [x + 0.301, 0.488, 0.255], brass)
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.347 + i * 0.141
      box(cabinet, [0.755, 0.126, 0.033], [0.812, y, 0.224], wood)
      box(cabinet, [0.112, 0.011, 0.019], [0.812, y + 0.006, 0.248], brass)
    }
    return group(cabinet, [0.73, 0.738, 0])
  }

  function makeGlobe(support: Object3D) {
    const globe = group(support, [0, 0, 0])
    cylinder(globe, 0.084, 0.111, 0.027, [0, 0.014, 0], wood)
    cylinder(globe, 0.028, 0.038, 0.039, [0, 0.046, 0], brass)
    const globeArc = mesh(globe, track(new TorusGeometry(0.164, 0.008, 8, 40, Math.PI)), brass, [0, 0.213, 0])
    globeArc.rotation.z = 1.21
    const tilt = group(globe, [0, 0.213, 0])
    tilt.rotation.z = -0.36
    rod(tilt, [0, -0.166, 0], [0, 0.166, 0], 0.006, brass)
    const globeSphereMat = finish('#E8E4CB', { map: globeMap })
    const globeSphere = mesh(tilt, track(new SphereGeometry(0.144, 32, 18)), globeSphereMat, [0,0,0])
    return { globe, globeSphere }
  }

  function makeReadingNook() {
    const seat = group(root, [...readingSeat])
    oval(seat, [0.59, 0.11, 0.55], [0, 0.103, 0], oat)
    const welt = ring(seat, 0.559, 0.008, [0, 0.109, 0], oat)
    welt.rotation.x = Math.PI / 2
    welt.scale.y = 0.95
    const cat = group(root, [-2.83, 0.026, 1.93], 1.94)
    const catMat = finish('#FFF1D5')
    oval(cat, [0.114, 0.113, 0.111], [0, 0.112, -0.006], catMat)
    oval(cat, [0.107, 0.088, 0.086], [0, 0.232, 0.022], catMat)
    for (const side of [-1, 1]) {
      const ear = cylinder(cat, 0.003, 0.043, 0.076, [side * 0.065, 0.303, 0.018], catMat)
      ear.rotation.z = -side * 0.27
      oval(cat, [0.030, 0.019, 0.042], [side * 0.052, 0.022, 0.074], catMat)
      oval(cat, [0.0065, 0.009, 0.005], [side * 0.041, 0.239, 0.101], wood)
    }
    oval(cat, [0.009, 0.006, 0.006], [0, 0.219, 0.108], terra)
    curve(cat, [[0.071, 0.071, -0.04], [0.126, 0.08, -0.07], [0.142, 0.154, -0.072], [0.115, 0.166, -0.06]], 0.019, catMat)
    return cat
  }

  function makeBed() {
    // 1.8m × 1.5m cozy wooden bed tucked into the south-east corner (clear of window, desk, and credenza)
    const bed = group(root, [2.93, 0, 2.79], Math.PI)
    const sheetMat = finish('#FAF3E6')
    const quiltMat = finish('#4B7A73')
    const shadeMat = finish('#F4D9A9', { style: 'glint' })

    // Tapered wooden legs & 1.52m × 1.82m rounded platform frame
    for (const x of [-0.68, 0.68]) {
      for (const z of [-0.82, 0.82]) {
        foot(bed, [x * 1.02, 0, z * 1.01], [x, 0.15, z], 0.024, 0.036, wood)
      }
    }
    box(bed, [1.52, 0.14, 1.82], [0, 0.21, 0], wood, 0.028)

    // Warm wooden headboard against the south wall
    box(bed, [1.54, 0.72, 0.075], [0, 0.58, -0.875], wood, 0.028)
    box(bed, [1.36, 0.44, 0.025], [0, 0.59, -0.832], finish('#B07D54'), 0.014)

    // Plush 1.46m × 1.76m mattress
    box(bed, [1.46, 0.21, 1.76], [0, 0.365, 0.01], sheetMat, 0.065)

    // Puffy duvet covering the lower two-thirds + crisp folded top-sheet collar
    box(bed, [1.5, 0.2, 1.24], [0, 0.395, 0.28], quiltMat, 0.078)
    box(bed, [1.49, 0.055, 0.22], [0, 0.482, -0.28], sheetMat, 0.024)

    // Foot throw blanket parametrically wrapped around the duvet's rounded shoulders
    const runnerGeo = track(new BoxGeometry(2, 0.022, 0.36, 44, 1, 4))
    const rPos = runnerGeo.getAttribute('position')
    const x0 = 0.75 - 0.078
    const y0 = 0.495 - 0.078
    for (let i = 0; i < rPos.count; i++) {
      const u = rPos.getX(i)
      const ry = rPos.getY(i)
      const au = Math.abs(u)
      if (au <= 0.72) {
        rPos.setXYZ(i, (u / 0.72) * x0, 0.495 + 0.014 + ry, rPos.getZ(i))
      } else {
        const theta = ((au - 0.72) / 0.28) * (Math.PI * 0.52)
        const rb = 0.078 + 0.014 + ry
        rPos.setXYZ(i, Math.sign(u) * (x0 + Math.sin(theta) * rb), y0 + Math.cos(theta) * rb, rPos.getZ(i))
      }
    }
    runnerGeo.computeVertexNormals()
    mesh(bed, runnerGeo, terra, [0, 0, 0.56])

    // Sculpted squircle sleeping pillows + small accent cushion
    const pillowGeo = track(new SphereGeometry(1, 32, 24))
    const pts = pillowGeo.getAttribute('position')
    const squircle = (v: number, exp: number) => Math.sign(v) * Math.abs(v) ** exp
    for (let i = 0; i < pts.count; i++) {
      const px = squircle(pts.getX(i), 0.68)
      const py = squircle(pts.getY(i), 0.72)
      const pz = squircle(pts.getZ(i), 0.84) * (1 - 0.65 * Math.abs(px * py))
      pts.setXYZ(i, px * (1 - 0.07 * py * py), py * (1 - 0.06 * px * px), pz)
    }
    pillowGeo.computeVertexNormals()

    for (const side of [-1, 1]) {
      const pillow = mesh(bed, pillowGeo, oat, [side * 0.36, 0.525, -0.63])
      pillow.scale.set(0.28, 0.13, 0.19)
      pillow.rotation.set(0.32, side * -0.05, side * -0.04)
    }
    const bolster = mesh(bed, pillowGeo, terra, [0, 0.52, -0.46])
    bolster.scale.set(0.2, 0.105, 0.12)
    bolster.rotation.set(0.22, 0.06, 0)

    // Matching compact wooden nightstand & warm bedside lamp beside the headboard
    const stand = group(root, [1.86, 0, 3.47], Math.PI)
    for (const x of [-0.16, 0.16]) {
      for (const z of [-0.13, 0.13]) {
        foot(stand, [x * 1.06, 0, z * 1.06], [x, 0.2, z], 0.015, 0.024, wood)
      }
    }
    box(stand, [0.42, 0.27, 0.36], [0, 0.33, 0], wood, 0.018)
    box(stand, [0.36, 0.18, 0.022], [0, 0.33, 0.176], finish('#B07D54'), 0.008)
    oval(stand, [0.013, 0.013, 0.016], [0, 0.33, 0.195], brass)

    cylinder(stand, 0.068, 0.082, 0.095, [0, 0.512, 0], oat)
    cylinder(stand, 0.014, 0.016, 0.07, [0, 0.585, 0], brass)
    const miniShadeProfile = [
      [0, -0.065], [0.115, -0.065], [0.124, -0.052], [0.104, 0.048], [0.078, 0.068], [0, 0.068],
    ].map(([r, y]) => new Vector2(r, y))
    mesh(stand, track(new LatheGeometry(miniShadeProfile, 28)), shadeMat, [0, 0.655, 0])

    const bedsideLight = track(new PointLight('#FFC184', 1.1, 2.8, 1.7))
    bedsideLight.position.set(0, 0.62, 0.08)
    stand.add(bedsideLight)
    return bedsideLight
  }

  makeChair()
  makeSofa()
  const { globe, globeSphere } = makeGlobe(makeCredenza())
  const floorLamp = makeFloorLamp()
  const cat = makeReadingNook()
  const bedsideLight = makeBed()
  return { root, floorLamp, globe, globeSphere, cat, accentLights: [bedsideLight] }
}
