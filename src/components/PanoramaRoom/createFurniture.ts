import type { PlaceContact } from './roomShadows'
import {
  CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group,
  InstancedMesh, LatheGeometry, MeshStandardMaterial, Object3D, Path, PlaneGeometry,
  PointLight, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type Texture,
} from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import { createArtPrint, createDeskWeaveTexture, createDeskWoodTexture, createFurnitureTextile } from './textures'

type Finish = MeshStandardMaterial
interface BookPlacement {
  position: XYZ
  size: XYZ
  angle: number
  color: string
}

export function createFurniture(track: Track, anisotropy: number, globeMap: Texture, plaidMap: Texture, placeContact: PlaceContact) {
  const root = new Group()
  const { group, mesh, box, rounded, rod, oval, cylinder, finish } = roomModel(track)
  const grain = track(createDeskWoodTexture(anisotropy))
  const linen = track(createFurnitureTextile('linen', anisotropy))
  const wood = finish('#e5bd96', 0.68, 0.04, { map: grain })
  const walnut = finish('#ad7959', 0.68, 0.04, { map: grain })
  const brass = finish('#deb483', 0.37, 0.58)
  const silver = finish('#d8d9cf', 0.4, 0.54)
  const enamel = finish('#435c60', 0.48, 0.26)
  const iron = finish('#3d4144', 0.55, 0.22)
  const rubber = finish('#393539', 0.92)
  const pottery = finish('#ede1c9', 0.3, 0.03)
  const terra = finish('#bd7655', 0.81)
  const soil = finish('#594634', 0.98)
  const greens = ['#497766', '#709577', '#829858'].map(color => finish(color, 0.72, 0, { side: DoubleSide }))
  const cloth = (tint: string) => finish(tint, 0.94, 0.01, { map: linen })
  const oat = cloth('#e9d9bc')
  const indigo = cloth('#647e96')
  const darkBlue = cloth('#506977')
  const rose = cloth('#c0816d')
  const wicker = finish('#f6ddaf', 0.9, 0, { map: track(createFurnitureTextile('wicker', anisotropy)) })
  const palette = ['#bc7358', '#718f83', '#e3bf8e', '#647c99', '#936e7e', '#b3aa88', '#cf9666']
  const covers = palette.map(color => finish(color, 0.81))
  const art = {
    sun: finish('#fff9ec', 0.89, 0, { map: track(createArtPrint('sun', anisotropy)) }),
    garden: finish('#fff9ec', 0.89, 0, { map: track(createArtPrint('garden', anisotropy)) }),
    board: finish('#fff8df', 0.64, 0, { map: track(createArtPrint('board', anisotropy)) }),
  }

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
  function pot(parent: Object3D, r: number, h: number, mat: Finish) {
    cylinder(parent, r, r * 0.75, h, [0, h / 2, 0], mat)
    cylinder(parent, r * 1.055, r * 1.035, h * 0.12, [0, h * 0.96, 0], mat)
    cylinder(parent, r * 0.94, r * 0.94, 0.005, [0, h * 1.025, 0], soil)
  }
  function vines(parent: Object3D, at: XYZ, yaw: number, size = 1) {
    const plant = group(parent, at, yaw)
    plant.scale.setScalar(size)
    pot(plant, 0.083, 0.126, terra)
    for (let i = 0; i < 3; i++) {
      const side = (i - 1) * 0.045
      const knots: XYZ[] = [[0.2 * side, 0.13, 0], [side, 0.181, 0.064], [side * 1.5, 0.122, 0.137]]
      for (let k = 1; k <= 4 + i; k++) {
        knots.push([side * 1.5 + 0.024 * Math.sin(k * 0.9 + i), 0.122 - k * 0.055, 0.15 + 0.008 * k])
      }
      curve(plant, knots, 0.0038, greens[0])
      knots.slice(1).forEach(([x, y, z], k) => {
        const sign = k % 2 ? -1 : 1
        const leaf = oval(plant, [0.034, 0.047, 0.011], [x + sign * 0.017, y - 0.019, z + 0.003], greens[(k + i) % 3])
        leaf.rotation.set(-0.26, 0.3 * sign, sign * 0.64)
      })
    }
  }
  function album(parent: Object3D, at: XYZ, w: number, h: number, d: number, cover: Finish, yaw = 0) {
    const book = group(parent, at, yaw)
    box(book, [w * 0.97, h * 0.8, d * 0.97], [0, h / 2, 0], oat, 0.002)
    for (const y of [0.05 * h, 0.95 * h]) box(book, [w, h * 0.1, d], [0, y, 0], cover, 0.002)
    box(book, [0.009, h, d], [-w / 2 + 0.003, h / 2, 0], cover, 0.003)
    return book
  }

  function makeChair() {
    const chair = group(root, [2.26, 0, 1.0], 2.35)
    placeContact(chair, 0.91, 0.91)
    cylinder(chair, 0.039, 0.04, 0.245, [0, 0.2025, 0], iron)
    cylinder(chair, 0.027, 0.027, 0.16, [0, 0.353, 0], silver)
    for (let i = 0; i < 5; i++) {
      const spoke = group(chair, [0, 0, 0], i * Math.PI * 2 / 5)
      foot(spoke, [0, 0.084, 0.29], [0, 0.146, 0], 0.017, 0.034, iron)
      box(spoke, [0.034, 0.048, 0.035], [0, 0.065, 0.29], silver)
      for (const x of [-0.024, 0.024]) {
        cylinder(spoke, 0.044, 0.044, 0.022, [x, 0.044, 0.29], rubber).rotation.z = Math.PI / 2
      }
    }
    box(chair, [0.52, 0.115, 0.49], [0, 0.476, 0.013], darkBlue, 0.055)
    oval(chair, [0.253, 0.055, 0.236], [0, 0.50, 0.013], indigo)
    curve(chair, [[0, 0.427, 0], [0, 0.419, -0.22], [0, 0.52, -0.272], [0, 0.774, -0.296]], 0.023, iron)
    // Bend the upholstered shell around the sitter across its width.
    const backGeo = track(rounded([0.50, 0.43, 0.102], 0.048).clone())
    const verts = backGeo.getAttribute('position')
    for (let i = 0; i < verts.count; i++) verts.setZ(i, verts.getZ(i) + 0.072 * (verts.getX(i) / 0.25) ** 2)
    backGeo.computeVertexNormals()
    const back = mesh(chair, backGeo, indigo, [0, 0.79, -0.255])
    back.rotation.x = -0.13
    for (const side of [-1, 1]) {
      curve(chair, [[side * 0.16, 0.431, -0.01], [side * 0.275, 0.449, -0.01], [side * 0.28, 0.653, -0.02]], 0.014, iron)
      box(chair, [0.064, 0.048, 0.254], [side * 0.28, 0.674, -0.016], walnut, 0.021)
    }
    for (const [index, angle] of [-0.99, -1.18].entries()) {
      const slipper = group(root, [2.48 + index * 0.12, 0, -0.485 + index * 0.095], angle)
      oval(slipper, [0.063, 0.02, 0.139], [0, 0.021, 0], walnut)
      oval(slipper, [0.059, 0.018, 0.132], [0, 0.03, 0], oat)
      oval(slipper, [0.063, 0.053, 0.079], [0, 0.05, 0.054], rose)
      curve(slipper, [[-0.054, 0.05, 0.018], [0, 0.087, -0.001], [0.054, 0.05, 0.018]], 0.006, oat)
    }
  }

  function makeLocker() {
    const cabinet = group(root, [3.39, 0, -1.99], -1.47)
    placeContact(cabinet, 1.12, 0.76)
    const blue = finish('#7292a0', 0.53, 0.34)
    const edge = finish('#496778', 0.49, 0.3)
    for (const x of [-0.314, 0.314]) for (const z of [-0.17, 0.17]) {
      foot(cabinet, [x, 0.008, z], [x, 0.112, z], 0.022, 0.032, edge)
    }
    box(cabinet, [0.78, 0.75, 0.46], [0, 0.473, 0], edge, 0.033)
    box(cabinet, [0.796, 0.026, 0.474], [0, 0.849, 0], blue, 0.012)
    for (const side of [-1, 1]) {
      const x = side * 0.19
      box(cabinet, [0.366, 0.703, 0.028], [x, 0.474, 0.231], blue, 0.013)
      for (let j = 0; j < 4; j++) {
        const y = 0.71 - j * 0.028
        box(cabinet, [0.192, 0.009, 0.006], [x, y, 0.247], edge)
        box(cabinet, [0.20, 0.009, 0.009], [x, y + 0.005, 0.248], blue)
      }
      box(cabinet, [0.034, 0.106, 0.013], [side * 0.063, 0.464, 0.25], edge)
      curve(cabinet, [[side * 0.063, 0.422, 0.25], [side * 0.063, 0.433, 0.275],
        [side * 0.063, 0.495, 0.275], [side * 0.063, 0.506, 0.25]], 0.009, silver)
    }
    const rack = group(cabinet, [-0.136, 0.862, 0], -0.1)
    box(rack, [0.324, 0.025, 0.21], [0, 0.012, 0], walnut)
    for (let i = 0; i < 4; i++) {
      const sleeve = group(rack, [0.008 * i, 0.024, 0.042 - i * 0.04])
      sleeve.rotation.x = -0.16 - i * 0.04
      box(sleeve, [0.272, 0.272, 0.012], [0, 0.136, 0], covers[i])
      if (!i) mesh(sleeve, track(new PlaneGeometry(0.25, 0.25)), art.sun, [0, 0.136, 0.007])
    }
    const record = cylinder(rack, 0.124, 0.124, 0.008, [0.057, 0.205, -0.065], rubber)
    record.rotation.x = 1.38
    cylinder(record, 0.042, 0.042, 0.009, [0, 0.002, 0], terra)
    oval(cabinet, [0.061, 0.089, 0.060], [0.203, 0.946, 0.018], pottery)
    cylinder(cabinet, 0.025, 0.032, 0.032, [0.203, 1.035, 0.018], pottery)

    // A laminated deck with rounded tips, curved along its length.
    const skate = group(root, [3.17, 0.391, -1.45], -1.30)
    skate.rotation.order = 'YXZ'
    skate.rotation.x = -0.21
    skate.rotation.z = -0.16
    const outline = new Shape()
    outline.absarc(0, 0.28, 0.098, 0, Math.PI, false)
    outline.lineTo(-0.098, -0.28)
    outline.absarc(0, -0.28, 0.098, Math.PI, 2 * Math.PI, false)
    outline.closePath()
    const deck = track(new ExtrudeGeometry(outline, { depth: 0.015, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }))
    const vertices = deck.getAttribute('position')
    const uv = deck.getAttribute('uv')
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i)
      vertices.setZ(i, vertices.getZ(i) - 1.7 * Math.max(0, Math.abs(y) - 0.22) ** 2)
      uv.setXY(i, vertices.getX(i) / 0.20 + 0.5, y / 0.764 + 0.5)
    }
    deck.computeVertexNormals()
    mesh(skate, deck, art.board, [0, 0, 0])
    for (const y of [-0.235, 0.235]) {
      box(skate, [0.068, 0.082, 0.019], [0, y, 0.024], silver)
      rod(skate, [0, y, 0.029], [0, y, 0.064], 0.019, iron)
      rod(skate, [-0.098, y, 0.061], [0.098, y, 0.061], 0.009, silver)
      for (const side of [-1, 1]) cylinder(skate, 0.032, 0.032, 0.027, [side * 0.086, y, 0.061], oat).rotation.z = Math.PI / 2
    }
  }

  function makeSofa() {
    const sofa = group(root, [0, 0, -3.13])
    placeContact(sofa, 3.35, 1.5)
    for (const x of [-1.04, 1.04]) for (const z of [-0.31, 0.31]) {
      foot(sofa, [x * 1.02, 0, z * 1.04], [x, 0.155, z], 0.031, 0.044, walnut)
    }
    box(sofa, [2.39, 0.23, 0.85], [0, 0.254, 0], darkBlue, 0.09)
    box(sofa, [2.22, 0.052, 0.75], [0, 0.154, 0], walnut, 0.023)
    for (const x of [-0.525, 0.525]) {
      box(sofa, [1.047, 0.197, 0.74], [x, 0.435, 0.052], indigo, 0.094)
      const back = box(sofa, [1.063, 0.56, 0.235], [x, 0.685, -0.264], indigo, 0.113)
      back.rotation.x = -0.16
    }
    for (const x of [-1.142, 1.142]) box(sofa, [0.245, 0.473, 0.854], [x, 0.481, -0.004], darkBlue, 0.112)

    // Pinch each corner into the piped edge, leaving a fuller central face.
    const pillowGeo = track(new SphereGeometry(1, 32, 24))
    const points = pillowGeo.getAttribute('position')
    const squircle = (v: number, exponent: number) => Math.sign(v) * Math.abs(v) ** exponent
    for (let i = 0; i < points.count; i++) {
      const x = squircle(points.getX(i), 0.56)
      const y = squircle(points.getY(i), 0.56)
      const z = squircle(points.getZ(i), 0.85) * (1 - 0.7 * Math.abs(x * y))
      points.setXYZ(i, x * (1 - 0.08 * y * y), y * (1 - 0.07 * x * x), z)
    }
    pillowGeo.computeVertexNormals()
    const plaid = finish('#fff0da', 0.93, 0.01, { map: plaidMap })
    for (const side of [-1, 1]) {
      const p = mesh(sofa, pillowGeo, side < 0 ? oat : plaid, [side * 0.78, 0.676, -0.018])
      p.scale.set(0.221, 0.20, 0.096)
      p.rotation.set(-0.21, side * -0.16, side * -0.20)
    }

    const knit = finish('#f4d9b5', 0.96, 0, { map: track(createFurnitureTextile('knit', anisotropy)), side: DoubleSide })
    const blanket = track(new PlaneGeometry(1, 1, 18, 26))
    // Section through the arm: across the top, around its nose, then down to the hem.
    const seam = new CatmullRomCurve3([
      new Vector3(0, 0.734, -0.305), new Vector3(0, 0.742, 0.155),
      new Vector3(0, 0.724, 0.356), new Vector3(0, 0.676, 0.425),
      new Vector3(0, 0.585, 0.452), new Vector3(0, 0.272, 0.472),
    ])
    function clothPoint(u: number, t: number): XYZ {
      const q = seam.getPointAt(t)
      const ripple = Math.sin(u * 18 + t * 1.8)
      const overhang = Math.max(0, Math.abs(u - 0.5) - 0.25)
      return [-1.125 + (u - 0.5) * 0.344, q.y + 0.011 * ripple - overhang * 0.25,
        q.z + 0.019 * ripple * t]
    }
    const bp = blanket.getAttribute('position')
    const uv = blanket.getAttribute('uv')
    for (let i = 0; i < bp.count; i++) bp.setXYZ(i, ...clothPoint(uv.getX(i), 1 - uv.getY(i)))
    blanket.computeVertexNormals()
    mesh(sofa, blanket, knit, [0, 0, 0])
    for (let i = 0; i < 19; i++) {
      const [x, y, z] = clothPoint((i + 0.3) / 19, 1)
      rod(sofa, [x, y, z], [x + 0.006 * Math.sin(i), y - 0.042 - 0.009 * (i % 3), z + 0.006], 0.0036, oat)
    }

    const sideTable = group(root, [1.64, 0, -2.98])
    placeContact(sideTable, 0.64, 0.64)
    for (let i = 0; i < 3; i++) {
      const angle = 2 * Math.PI * i / 3
      foot(sideTable, [0.19 * Math.cos(angle), 0, 0.19 * Math.sin(angle)],
        [0.127 * Math.cos(angle), 0.448, 0.127 * Math.sin(angle)], 0.014, 0.025, walnut)
    }
    cylinder(sideTable, 0.246, 0.234, 0.041, [0, 0.466, 0], wood)
    cylinder(sideTable, 0.12, 0.115, 0.012, [-0.019, 0.493, 0.018], enamel)
    cylinder(sideTable, 0.052, 0.039, 0.083, [-0.013, 0.541, 0.015], pottery)
    cylinder(sideTable, 0.047, 0.047, 0.003, [-0.013, 0.584, 0.015], walnut)
    ring(sideTable, 0.026, 0.006, [0.039, 0.549, 0.015], pottery)
    album(root, [0.98, 0.034, -1.62], 0.34, 0.037, 0.24, covers[3], 0.28)
    album(root, [0.98, 0.071, -1.62], 0.30, 0.027, 0.22, covers[2], 0.14)
  }

  function makeFloorLamp() {
    const lamp = group(root, [-2.08, 0, -2.97])
    placeContact(lamp, 0.57, 0.57)
    cylinder(lamp, 0.195, 0.213, 0.045, [0, 0.023, 0], walnut)
    cylinder(lamp, 0.12, 0.138, 0.021, [0, 0.055, 0], brass)
    cylinder(lamp, 0.019, 0.028, 1.39, [0, 0.765, 0], wood)
    cylinder(lamp, 0.021, 0.023, 0.167, [0, 1.47, 0], brass)
    const shadeMat = finish('#f2dfbe', 0.91, 0.01, { map: linen, emissive: '#ffc187', side: DoubleSide })
    const shade = track(new CylinderGeometry(0.165, 0.268, 0.337, 72, 1, true))
    const p = shade.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const fold = 1 + 0.021 * Math.cos(36 * Math.atan2(p.getX(i), p.getZ(i)))
      p.setXYZ(i, fold * p.getX(i), p.getY(i), fold * p.getZ(i))
    }
    shade.computeVertexNormals()
    mesh(lamp, shade, shadeMat, [0, 1.59, 0])
    for (const [y, r] of [[1.422, 0.268], [1.758, 0.165]]) ring(lamp, r, 0.006, [0, y, 0], oat).rotation.x = Math.PI / 2
    rod(lamp, [0.097, 1.51, 0], [0.097, 1.32, 0], 0.0025, brass)
    oval(lamp, [0.011, 0.02, 0.011], [0.097, 1.314, 0], walnut)
    const light = track(new PointLight('#ffc589', 0.45, 3.8, 1.65))
    light.position.set(0, 1.47, 0)
    lamp.add(light)
    return { lamp, light, shadeMat }
  }

  function makeMonstera(parent: Object3D) {
    placeContact(parent, 0.51, 0.51)
    pot(parent, 0.182, 0.335, oat)
    for (const y of [0.06, 0.09, 0.12, 0.28]) {
      ring(parent, 0.1365 + y / 0.335 * 0.0455, 0.003, [0, y, 0], pottery).rotation.x = Math.PI / 2
    }
    // Lobes and incisions cut into the silhouette. The petiole meets the central vein at (0,0).
    const leaf = new Shape()
    leaf.moveTo(0, 0)
    leaf.bezierCurveTo(-0.115, 0.10, -0.179, 0.014, -0.134, -0.071)
    leaf.lineTo(-0.039, -0.090)
    leaf.quadraticCurveTo(-0.092, -0.100, -0.133, -0.092)
    leaf.quadraticCurveTo(-0.125, -0.141, -0.102, -0.161)
    leaf.lineTo(-0.026, -0.142)
    leaf.lineTo(-0.091, -0.181)
    leaf.quadraticCurveTo(-0.055, -0.219, 0, -0.280)
    leaf.quadraticCurveTo(0.072, -0.213, 0.102, -0.157)
    leaf.lineTo(0.036, -0.138)
    leaf.lineTo(0.117, -0.137)
    leaf.quadraticCurveTo(0.143, -0.113, 0.151, -0.076)
    leaf.lineTo(0.042, -0.084)
    leaf.lineTo(0.149, -0.051)
    leaf.bezierCurveTo(0.17, 0.034, 0.076, 0.078, 0, 0)
    for (const x of [-0.058, 0.065]) {
      const hole = new Path()
      hole.absellipse(x, -0.038, 0.013, 0.027, 0, Math.PI * 2, true, x > 0 ? -0.8 : 0.8)
      leaf.holes.push(hole)
    }
    const blade = track(new ShapeGeometry(leaf, 9))
    const p = blade.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setZ(i, -0.24 * Math.abs(p.getX(i)) - 0.42 * p.getY(i) ** 2)
    blade.computeVertexNormals()
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4
      const height = 0.68 + (i % 3) * 0.128 + 0.014 * i
      const spread = 0.16 + (i % 4) * 0.048
      const x = spread * Math.sin(angle)
      const z = spread * Math.cos(angle)
      curve(parent, [[0.025 * Math.sin(angle), 0.334, 0.025 * Math.cos(angle)],
        [x * 0.28, height - 0.16, z * 0.28], [x, height, z]], 0.0065, greens[0])
      const joint = group(parent, [x, height, z], angle)
      joint.rotation.order = 'YXZ'
      joint.rotation.x = -0.65 - (i % 3) * 0.20
      mesh(joint, blade, greens[i % 3], [0, 0, 0])
      curve(joint, [[0, 0, 0.002], [0, -0.14, -0.005], [0, -0.27, -0.029]], 0.0025, greens[2])
    }
  }

  function makeCredenza() {
    const cabinet = group(root, [0, 0, 3.32], Math.PI)
    placeContact(cabinet, 3.35, 1.0)
    for (const x of [-1.01, 1.01]) for (const z of [-0.174, 0.174]) {
      foot(cabinet, [x * 1.065, 0, z * 1.24], [x, 0.244, z], 0.021, 0.038, walnut)
    }
    box(cabinet, [2.15, 0.07, 0.372], [0, 0.222, 0], walnut)
    box(cabinet, [2.47, 0.465, 0.478], [0, 0.487, -0.018], walnut, 0.029)
    for (const y of [0.264, 0.721]) box(cabinet, [2.50, 0.034, 0.538], [0, y, 0], wood, 0.015)
    for (const x of [-1.224, 1.224]) box(cabinet, [0.045, 0.461, 0.528], [x, 0.491, 0], walnut)
    for (const x of [-0.793, 0.012]) {
      box(cabinet, [0.787, 0.405, 0.025], [x, 0.491, 0.223], walnut)
      for (let j = 0; j < 18; j++) {
        box(cabinet, [0.025, 0.376, 0.017], [x - 0.354 + j * 0.0416, 0.49, 0.24], wood)
      }
      box(cabinet, [0.023, 0.113, 0.022], [x + 0.301, 0.488, 0.255], brass)
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.347 + i * 0.141
      box(cabinet, [0.755, 0.126, 0.033], [0.812, y, 0.224], wood)
      box(cabinet, [0.112, 0.011, 0.019], [0.812, y + 0.006, 0.248], brass)
    }
    const surface = group(cabinet, [0, 0.738, 0])
    const camera = group(surface, [-0.73, 0, 0.05], 0.14)
    box(camera, [0.231, 0.134, 0.099], [0, 0.068, 0], rubber, 0.016)
    for (const y of [0.009, 0.132]) box(camera, [0.232, 0.018, 0.103], [0, y, 0], silver)
    for (const [z, r, h, m] of [[0.064, 0.056, 0.029, brass], [0.087, 0.05, 0.039, iron],
      [0.11, 0.042, 0.014, silver], [0.119, 0.032, 0.006, enamel]] as const) {
      cylinder(camera, r, r, h, [0.014, 0.067, z], m).rotation.x = Math.PI / 2
    }
    box(camera, [0.049, 0.027, 0.011], [-0.072, 0.111, 0.049], brass)
    box(camera, [0.038, 0.018, 0.009], [-0.072, 0.111, 0.056], enamel)
    cylinder(camera, 0.013, 0.013, 0.013, [0.072, 0.148, 0], brass)
    box(surface, [0.073, 0.054, 0.062], [-0.529, 0.027, 0.053], covers[2]).rotation.y = -0.24
    cylinder(surface, 0.025, 0.025, 0.064, [-0.459, 0.032, 0.07], rubber)
    album(surface, [-0.135, 0, 0.019], 0.35, 0.042, 0.25, covers[1], 0.06)
    album(surface, [-0.143, 0.042, 0.016], 0.31, 0.032, 0.242, covers[0], -0.12)
    const upright = group(surface, [0.20, 0, 0], 0.055)
    for (let i = 0; i < 3; i++) {
      const height = 0.205 + i * 0.018
      box(upright, [0.035, height, 0.168], [i * 0.045, height / 2 + 0.004, 0], covers[i + 2]).rotation.z = -0.09
    }
    box(upright, [0.115, 0.009, 0.174], [0.117, 0.005, 0], brass)
    box(upright, [0.009, 0.163, 0.174], [0.17, 0.082, 0], brass)
    const vase = group(surface, [0.77, 0, -0.04])
    const profile = [[0,0],[0.053,0],[0.081,0.031],[0.087,0.082],[0.070,0.127],[0.034,0.157],[0.031,0.20],[0.024,0.20],[0.024,0.167]]
    mesh(vase, track(new LatheGeometry(profile.map(([r,h]) => new Vector2(r,h)), 24)), pottery, [0,0,0])
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.092
      const h = 0.284 + i * 0.02
      rod(vase, [0, 0.166, 0], [x, h, -0.022], 0.0035, greens[0])
      oval(vase, [0.021, 0.045, 0.008], [x, h, -0.022], greens[i]).rotation.z = -x * 6
    }
    cylinder(surface, 0.11, 0.105, 0.011, [0.992, 0.006, 0.08], walnut)
    cylinder(surface, 0.040, 0.039, 0.069, [0.991, 0.047, 0.083], terra)
    cylinder(surface, 0.036, 0.036, 0.003, [0.991, 0.082, 0.083], oat)
    rod(surface, [0.991, 0.083, 0.083], [0.991, 0.091, 0.083], 0.002, iron)
    makeMonstera(group(root, [-1.80, 0, 3.20], Math.PI))
  }

  function makeBookcase() {
    const shelf = group(root, [-3.40, 0, -1.57], Math.PI / 2)
    placeContact(shelf, 1.85, 0.84)
    for (const x of [-0.612, 0.612]) for (const z of [-0.195, 0.195]) {
      box(shelf, [0.033, 2.37, 0.033], [x, 1.185, z], enamel)
    }
    const books: BookPlacement[] = []
    const shelfHeight = (tier: number) => 0.205 + tier * 0.48
    for (let tier = 0; tier < 5; tier++) {
      const y = shelfHeight(tier)
      box(shelf, [1.27, 0.042, 0.459], [0, y - 0.021, 0], wood, 0.013)
      const count = [10, 12, 5, 11, 10][tier]
      let edge = [-0.556, -0.216, 0.201, -0.534, -0.527][tier]
      for (let i = 0; i < count; i++) {
        const seed = i + tier * 13
        const w = 0.030 + (seed * 7 % 19) * 0.0015
        const h = 0.206 + (seed * 17 % 14) * 0.01
        const d = 0.19 + (seed % 5) * 0.011
        const angle = i === count - 1 || (i === 2 && tier === 1) ? -0.14 : 0
        books.push({ position: [edge + w / 2 + Math.abs(Math.sin(angle)) * h / 2, y + h / 2 + 0.002, 0.045 + seed % 3 * 0.009],
          size: [w, h, d], angle, color: palette[(seed * 3 + Math.floor(i / 3)) % palette.length] })
        edge += w + 0.004 + Math.abs(Math.sin(angle)) * h
      }
      box(shelf, [0.12, 0.008, 0.193], [edge - 0.044, y + 0.004, 0.043], brass)
      box(shelf, [0.009, 0.168, 0.19], [edge + 0.011, y + 0.084, 0.043], brass)
      if (tier === 0 || tier === 1) {
        const x = tier === 0 ? 0.36 : -0.407
        box(shelf, [0.307, 0.183, 0.279], [x, y + 0.092, 0.015], wicker, 0.017)
        box(shelf, [0.319, 0.026, 0.289], [x, y + 0.186, 0.015], wicker)
        box(shelf, [0.077, 0.022, 0.009], [x, y + 0.116, 0.159], walnut)
      }
      if (tier === 3 || tier === 2) {
        const x = tier === 3 ? 0.37 : -0.402
        let bottom = y
        for (let i = 0; i < 3; i++) {
          const thick = 0.039 - i * 0.003
          books.push({ position: [x + i * 0.006, bottom + thick / 2, 0.046],
            size: [thick, 0.241 - i * 0.012, 0.186], angle: Math.PI / 2, color: palette[(i + tier) % palette.length] })
          bottom += thick
        }
        if (tier === 3) {
          oval(shelf, [0.060, 0.041, 0.044], [x - 0.007, bottom + 0.04, 0.06], pottery)
          oval(shelf, [0.027, 0.027, 0.026], [x + 0.036, bottom + 0.072, 0.06], pottery)
          foot(shelf, [x + 0.061, bottom + 0.075, 0.06], [x + 0.082, bottom + 0.071, 0.06], 0.012, 0.001, brass)
        }
      }
    }

    // Three instanced draws for the bindings, gilt spine bands and exposed page blocks.
    const makeInstances = (count: number, mat: Finish) => {
      const batch = track(new InstancedMesh(rounded([1, 1, 1], 0.032), mat, count))
      shelf.add(batch)
      return batch
    }
    const bindings = makeInstances(books.length, finish('#ffffff', 0.85))
    const bands = makeInstances(books.length * 2, brass)
    const pages = makeInstances(books.length, oat)
    const pose = new Object3D()
    const local = new Object3D()
    const tint = new Color()
    books.forEach((b, i) => {
      const [w, h, d] = b.size
      pose.position.set(...b.position)
      pose.rotation.z = b.angle
      pose.scale.set(...b.size)
      pose.updateMatrix()
      bindings.setMatrixAt(i, pose.matrix)
      bindings.setColorAt(i, tint.set(b.color))
      for (let j = 0; j < 2; j++) {
        local.position.set(0, j ? -0.317 : 0.306, 0.505)
        local.scale.set(0.72, (j ? 0.004 : 0.009) / h, 0.002 / d)
        local.updateMatrix()
        bands.setMatrixAt(i * 2 + j, local.matrix.premultiply(pose.matrix))
      }
      local.position.set(0, 0.497, -0.007)
      local.scale.set(Math.max(0.6, 1 - 0.005 / w), 0.012, 0.92)
      local.updateMatrix()
      pages.setMatrixAt(i, local.matrix.premultiply(pose.matrix))
    })
    vines(shelf, [0.38, shelfHeight(4), 0.056], 0, 1)
    const globe = group(shelf, [-0.027, shelfHeight(2), 0.066])
    cylinder(globe, 0.084, 0.111, 0.027, [0, 0.014, 0], walnut)
    cylinder(globe, 0.028, 0.038, 0.039, [0, 0.046, 0], brass)
    const globeArc = mesh(globe, track(new TorusGeometry(0.164, 0.008, 8, 40, Math.PI)), brass, [0, 0.213, 0])
    globeArc.rotation.z = 1.21
    const tilt = group(globe, [0, 0.213, 0])
    tilt.rotation.z = -0.36
    rod(tilt, [0, -0.166, 0], [0, 0.166, 0], 0.006, brass)
    const globeSphereMat = finish('#f4ead4', 0.59, 0.06, { map: globeMap, emissiveMap: globeMap, emissive: '#ffda98' })
    const globeSphere = mesh(tilt, track(new SphereGeometry(0.144, 32, 18)), globeSphereMat, [0,0,0])
    return { globe, globeSphere, globeSphereMat }
  }

  function makeMusicCorner() {
    const corner = group(root, [-3.31, 0, -2.50], 1.05)
    const stand = group(corner, [0, 0, -0.01])
    for (const side of [-1, 1]) {
      rod(stand, [side * 0.163, 0.012, 0.066], [0, 0.432, -0.095], 0.015, walnut)
      rod(stand, [side * 0.163, 0.012, -0.177], [0, 0.432, -0.095], 0.013, walnut)
      curve(stand, [[side * 0.115, 0.115, -0.039], [side * 0.115, 0.106, 0.094], [side * 0.115, 0.146, 0.113]], 0.014, rubber)
    }
    const guitar = group(corner, [-0.038, 0.105, 0.050])
    guitar.rotation.set(-0.115, 0, -0.18)
    const body = new Shape()
    body.moveTo(-0.022, 0.424)
    body.bezierCurveTo(-0.075, 0.389, -0.064, 0.493, -0.106, 0.479)
    body.bezierCurveTo(-0.193, 0.378, -0.092, 0.319, -0.125, 0.248)
    body.bezierCurveTo(-0.161, 0.197, -0.235, 0.14, -0.18, 0.059)
    body.bezierCurveTo(-0.13, -0.027, 0.124, -0.023, 0.178, 0.068)
    body.bezierCurveTo(0.218, 0.155, 0.127, 0.211, 0.113, 0.255)
    body.bezierCurveTo(0.09, 0.311, 0.17, 0.357, 0.128, 0.396)
    body.bezierCurveTo(0.105, 0.415, 0.085, 0.347, 0.038, 0.372)
    body.lineTo(0.024, 0.425)
    body.closePath()
    mesh(guitar, track(new ExtrudeGeometry(body, { depth: 0.047, bevelEnabled: true, bevelThickness: 0.008,
      bevelSize: 0.009, bevelSegments: 3, curveSegments: 10 })), finish('#b76542', 0.37, 0.09, { map: grain }), [0, 0, -0.024])
    const guard = new Shape()
    guard.moveTo(-0.046, 0.35)
    guard.quadraticCurveTo(0.04, 0.41, 0.102, 0.365)
    guard.quadraticCurveTo(0.054, 0.305, 0.101, 0.238)
    guard.quadraticCurveTo(0.181, 0.153, 0.084, 0.111)
    guard.quadraticCurveTo(0.018, 0.128, -0.048, 0.226)
    guard.closePath()
    mesh(guitar, track(new ShapeGeometry(guard)), pottery, [0, 0, 0.033])
    box(guitar, [0.058, 0.53, 0.034], [0, 0.626, 0.012], walnut)
    box(guitar, [0.055, 0.53, 0.009], [0, 0.626, 0.032], rubber, 0.003)
    for (let i = 1; i <= 19; i++) {
      const y = 0.88 - 0.72 * (1 - 2 ** (-i / 12))
      box(guitar, [0.053, 0.0026, 0.003], [0, y, 0.038], silver)
    }
    const head = group(guitar, [0, 0.878, 0.012])
    head.rotation.z = -0.12
    box(head, [0.077, 0.157, 0.03], [0, 0.073, 0], wood, 0.014)
    for (let i = 0; i < 6; i++) {
      const sign = i % 2 ? 1 : -1
      const y = 0.025 + Math.floor(i / 2) * 0.044
      rod(head, [sign * 0.026, y, 0], [sign * 0.057, y, 0], 0.0045, silver)
      oval(head, [0.010, 0.012, 0.007], [sign * 0.058, y, 0], pottery)
    }
    for (const y of [0.238, 0.312]) box(guitar, [0.077, 0.022, 0.012], [0, y, 0.039], iron)
    box(guitar, [0.084, 0.032, 0.014], [0, 0.175, 0.041], silver)
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.007
      rod(guitar, [x, 0.171, 0.049], [x * 0.85, 0.89, 0.04], 0.00085, silver)
    }
    for (const y of [0.145, 0.187]) cylinder(guitar, 0.012, 0.015, 0.011, [0.103, y, 0.04], brass).rotation.x = Math.PI / 2

    const amp = group(root, [-3.13, 0, -2.99], 0.88)
    placeContact(amp, 0.7, 0.45)
    for (const x of [-0.17, 0.17]) for (const z of [-0.083, 0.083]) cylinder(amp, 0.023, 0.022, 0.031, [x, 0.016, z], rubber)
    box(amp, [0.475, 0.393, 0.246], [0, 0.222, 0], enamel, 0.025)
    box(amp, [0.426, 0.285, 0.012], [0, 0.194, 0.126], brass, 0.006)
    const grille = finish('#e2c3a4', 0.87, 0.01, { map: track(createDeskWeaveTexture('grille', anisotropy)) })
    box(amp, [0.416, 0.276, 0.012], [0, 0.195, 0.133], grille)
    box(amp, [0.411, 0.043, 0.009], [0, 0.367, 0.121], iron)
    for (let i = 0; i < 6; i++) cylinder(amp, 0.009, 0.012, 0.013, [-0.146 + i * 0.047, 0.369, 0.133], brass).rotation.x = Math.PI / 2
    for (const x of [-0.217, 0.217]) for (const y of [0.052, 0.39]) box(amp, [0.039, 0.036, 0.056], [x, y, 0.099], brass)
    curve(amp, [[-0.077, 0.418, 0], [-0.063, 0.449, 0], [0.061, 0.449, 0], [0.079, 0.418, 0]], 0.009, rubber)
    return guitar
  }

  function makeReadingNook() {
    const seat = group(root, [-2.65, 0, 2.25])
    oval(seat, [0.58, 0.095, 0.55], [0, 0.083, 0], oat)
    const welt = ring(seat, 0.559, 0.008, [0, 0.084, 0], covers[2])
    welt.rotation.x = Math.PI / 2
    welt.scale.y = 0.95
    const sketch = album(root, [-2.16, 0.002, 1.91], 0.213, 0.019, 0.27, covers[1], -0.44)
    mesh(sketch, track(new PlaneGeometry(0.177, 0.224)), art.garden, [0, 0.020, 0]).rotation.x = -Math.PI / 2
    const cat = group(root, [-3.01, 0, 1.46], 1.94)
    const catMat = finish('#fff1d5', 0.41, 0.02, { emissive: '#ffc573' })
    oval(cat, [0.114, 0.113, 0.111], [0, 0.112, -0.006], catMat)
    oval(cat, [0.107, 0.088, 0.086], [0, 0.232, 0.022], catMat)
    for (const side of [-1, 1]) {
      const ear = cylinder(cat, 0.003, 0.043, 0.076, [side * 0.065, 0.303, 0.018], catMat)
      ear.rotation.z = -side * 0.27
      oval(cat, [0.030, 0.019, 0.042], [side * 0.052, 0.022, 0.074], catMat)
      oval(cat, [0.0065, 0.009, 0.005], [side * 0.041, 0.239, 0.101], walnut)
    }
    oval(cat, [0.009, 0.006, 0.006], [0, 0.219, 0.108], terra)
    curve(cat, [[0.071, 0.071, -0.04], [0.126, 0.08, -0.07], [0.142, 0.154, -0.072], [0.115, 0.166, -0.06]], 0.019, catMat)
    return { cat, catMat }
  }

  function addWallDetails() {
    for (const [z, y, w, h, paint] of [[-2.47, 1.90, 0.39, 0.50, art.sun], [-2.00, 1.75, 0.28, 0.37, art.garden]] as const) {
      const frame = group(root, [3.775, y, z], -Math.PI / 2)
      box(frame, [w, h, 0.028], [0, 0, 0], walnut)
      mesh(frame, track(new PlaneGeometry(w - 0.027, h - 0.027)), paint, [0, 0, 0.015])
    }
    const clock = group(root, [2.61, 1.88, 3.754], Math.PI)
    cylinder(clock, 0.201, 0.201, 0.042, [0, 0, 0], walnut).rotation.x = Math.PI / 2
    cylinder(clock, 0.183, 0.183, 0.008, [0, 0, 0.024], pottery).rotation.x = Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      box(clock, [0.006, i % 3 ? 0.011 : 0.020, 0.003], [0.155 * Math.sin(a), 0.155 * Math.cos(a), 0.03], walnut).rotation.z = -a
    }
    const hands = group(clock, [0, 0, 0.034])
    const hourHand = group(hands, [0, 0, 0])
    box(hourHand, [0.016, 0.074, 0.008], [0, 0.028, 0], iron, 0.003)
    const minuteHand = group(hands, [0, 0, 0.006])
    box(minuteHand, [0.01, 0.108, 0.006], [0, 0.042, 0], iron, 0.002)
    const secondHand = group(hands, [0, 0, 0.012])
    box(secondHand, [0.0045, 0.128, 0.004], [0, 0.042, 0], brass, 0.0015)
    oval(clock, [0.014, 0.014, 0.008], [0, 0, 0.052], brass)
    for (const x of [1.17, 2.17]) {
      rod(root, [x, 2.508, -3.78], [x, 2.748, -3.57], 0.011, brass)
      box(root, [0.034, 0.245, 0.019], [x, 2.632, -3.782], brass)
      box(root, [0.034, 0.017, 0.207], [x, 2.747, -3.68], brass)
    }
    vines(root, [2.23, 2.808, -3.667], 0)
    vines(root, [3.72, 1.190, -0.98], -Math.PI / 2, 0.90)
    return { hourHand, minuteHand, secondHand }
  }

  makeChair()
  makeLocker()
  makeSofa()
  makeCredenza()
  const clockHands = addWallDetails()
  const floorLamp = makeFloorLamp()
  const { globe, globeSphere, globeSphereMat } = makeBookcase()
  const guitar = makeMusicCorner()
  const { cat, catMat } = makeReadingNook()
  return { root, floorLamp, globe, globeSphere, globeSphereMat, guitar, cat, catMat, clockHands }
}
