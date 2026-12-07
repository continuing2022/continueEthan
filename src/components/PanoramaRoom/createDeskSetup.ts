import {
  BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, InstancedMesh, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry,
  SphereGeometry, SpotLight, TorusGeometry, Vector2, Vector3,
  type MeshStandardMaterialParameters,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  createDeskDisplayTexture, createDeskPageTexture, createDeskWeaveTexture, createDeskWoodTexture,
  createLatteTexture,
} from './textures'

type Track = <T extends { dispose(): void }>(resource: T) => T
type XYZ = [number, number, number]
type Finish = MeshStandardMaterial

/** A real model face, with its local +Z pointing out of the display or paper. */
export interface DeskSurfaceAnchor {
  face: Mesh<PlaneGeometry, Finish>
  width: number
  height: number
}

export function createDeskSetup(track: Track, anisotropy: number) {
  // In desk space X runs left to right and +Z points out from the window.
  const root = new Group()
  root.position.set(3.15, 0, 0.04)
  root.rotation.y = -Math.PI / 2

  const finish = (color: string, roughness: number, metalness = 0, extra: MeshStandardMaterialParameters = {}) =>
    track(new MeshStandardMaterial({ color, roughness, metalness, ...extra }))
  const grain = track(createDeskWoodTexture(anisotropy))
  const oak = finish('#fff2df', 0.68, 0.04, { map: grain })
  const walnut = finish('#a97654', 0.65, 0.04, { map: grain })
  const brass = finish('#d9ae6c', 0.32, 0.73)
  const alloy = finish('#b9c2c6', 0.38, 0.7)
  const enamel = finish('#334d4c', 0.42, 0.27)
  const graphite = finish('#28313b', 0.48, 0.2)
  const rubber = finish('#302f31', 0.91)
  const ivory = finish('#f4e6cc', 0.78)
  const leather = finish('#9b503d', 0.72)
  const unitSphere = track(new SphereGeometry(1, 16, 12))

  function group(parent: Object3D, position: XYZ, yaw = 0) {
    const assembly = new Group()
    assembly.position.set(...position)
    assembly.rotation.y = yaw
    parent.add(assembly)
    return assembly
  }
  function mesh<G extends BufferGeometry>(parent: Object3D, geometry: G, material: Finish, position: XYZ) {
    const part = new Mesh(geometry, material)
    part.position.set(...position)
    parent.add(part)
    return part
  }
  const boxes = new Map<string, RoundedBoxGeometry>()
  function rounded(dimensions: XYZ, radius: number) {
    const key = [...dimensions, radius].join('/')
    let geo = boxes.get(key)
    if (!geo) {
      geo = track(new RoundedBoxGeometry(...dimensions, 2, radius))
      boxes.set(key, geo)
    }
    return geo
  }
  function box(parent: Object3D, dimensions: XYZ, position: XYZ, material: Finish, radius = 0.008) {
    return mesh(parent, rounded(dimensions, radius), material, position)
  }
  function cylinder(parent: Object3D, top: number, bottom: number, height: number, position: XYZ, material: Finish) {
    return mesh(parent, track(new CylinderGeometry(top, bottom, height, 24)), material, position)
  }
  function rod(parent: Object3D, start: XYZ, end: XYZ, radius: number, material: Finish) {
    const a = new Vector3(...start)
    const b = new Vector3(...end)
    const part = cylinder(parent, radius, radius, a.distanceTo(b), [0, 0, 0], material)
    part.position.addVectors(a, b).multiplyScalar(0.5)
    part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
    return part
  }
  function oval(parent: Object3D, radii: XYZ, position: XYZ, material: Finish) {
    const part = mesh(parent, unitSphere, material, position)
    part.scale.set(...radii)
    return part
  }
  function face(parent: Object3D, width: number, height: number, position: XYZ, material: Finish): DeskSurfaceAnchor {
    return { face: mesh(parent, track(new PlaneGeometry(width, height)), material, position), width, height }
  }
  function displayMaterial(kind: 'laptop' | 'editor') {
    const texture = track(createDeskDisplayTexture(kind, anisotropy))
    return finish('#ccd2d5', 0.46, 0.05, { map: texture, emissive: '#e7f7ff', emissiveMap: texture, emissiveIntensity: 0.66 })
  }

  const topY = 0.79
  const top = group(root, [0, topY, 0])
  box(top, [2.32, 0.065, 0.96], [0, -0.0325, 0], oak, 0.025)
  for (const z of [-0.35, 0.35]) {
    cylinder(root, 0.048, 0.029, 0.71, [-1.02, 0.37, z], walnut)
    cylinder(root, 0.032, 0.034, 0.022, [-1.02, 0.011, z], rubber)
  }
  rod(root, [-1.02, 0.25, -0.35], [-1.02, 0.25, 0.35], 0.022, walnut)
  rod(root, [-1.02, 0.62, -0.35], [0.84, 0.62, -0.35], 0.028, walnut)
  box(root, [0.55, 0.66, 0.73], [0.82, 0.395, -0.02], walnut, 0.023)
  box(root, [0.46, 0.07, 0.60], [0.82, 0.035, -0.02], graphite)
  for (let i = 0; i < 3; i++) {
    const y = 0.186 + i * 0.208
    box(root, [0.51, 0.191, 0.035], [0.82, y, 0.355], oak, 0.012)
    for (const x of [0.762, 0.878]) rod(root, [x, y + 0.02, 0.37], [x, y + 0.02, 0.393], 0.006, brass)
    box(root, [0.13, 0.014, 0.016], [0.82, y + 0.02, 0.393], brass)
  }

  // Headphones hung from a peg under the front lip.
  rod(root, [-0.86, 0.736, 0.425], [-0.86, 0.736, 0.503], 0.012, brass)
  const phones = group(root, [-0.86, 0.638, 0.5], -0.13)
  mesh(phones, track(new TorusGeometry(0.087, 0.011, 8, 28, Math.PI)), rubber, [0, 0.006, 0])
  for (const sign of [-1, 1]) {
    rod(phones, [sign * 0.087, 0.006, 0], [sign * 0.084, -0.049, 0], 0.007, alloy)
    oval(phones, [0.023, 0.046, 0.034], [sign * 0.082, -0.06, 0], graphite)
    oval(phones, [0.012, 0.041, 0.032], [sign * 0.061, -0.06, 0], leather)
  }

  // A shallow walnut riser keeps the tuning dial visible above the open laptop.
  const riser = group(top, [-0.956, 0, -0.315], 0.10)
  for (const x of [-0.154, 0.154]) box(riser, [0.022, 0.143, 0.178], [x, 0.0715, 0], walnut)
  box(riser, [0.364, 0.019, 0.197], [0, 0.152, 0], oak)
  const radio = group(riser, [0, 0.1615, 0])
  for (const x of [-0.114, 0.114]) box(radio, [0.044, 0.012, 0.12], [x, 0.006, 0], rubber)
  box(radio, [0.335, 0.195, 0.15], [0, 0.105, 0], walnut, 0.02)
  const radioGrilleMat = finish('#f2d9ad', 0.86, 0.02, {
    map: track(createDeskWeaveTexture('grille', anisotropy)), emissive: '#c38d53', emissiveIntensity: 0.05,
  })
  box(radio, [0.205, 0.15, 0.009], [-0.047, 0.106, 0.076], radioGrilleMat)
  box(radio, [0.081, 0.043, 0.009], [0.106, 0.15, 0.076], graphite)
  for (let i = 0; i < 9; i++) box(radio, [0.002, i % 2 ? 0.008 : 0.015, 0.002], [0.075 + i * 0.008, 0.15, 0.082], ivory)
  box(radio, [0.003, 0.025, 0.002], [0.12, 0.15, 0.084], leather)
  for (const x of [0.084, 0.13]) cylinder(radio, 0.019, 0.019, 0.014, [x, 0.067, 0.083], brass).rotation.x = Math.PI / 2

  // Fractional key widths preserve the spacebar, return and modifier silhouettes.
  function keyboard(parent: Object3D, pitch: number, height: number, mechanical: boolean) {
    const rows = [
      Array<number>(14).fill(1), [1.5, ...Array<number>(11).fill(1), 1.5],
      [1.75, ...Array<number>(10).fill(1), 2.25], [2.25, ...Array<number>(9).fill(1), 2.75],
      [1.25, 1.25, 1.5, 6, 1, 1, 1, 1],
    ]
    const geometry = rounded([pitch * 0.87, height, pitch * 0.85], height * 0.28)
    const keys = track(new InstancedMesh(geometry, finish('#ffffff', 0.67), rows.flat().length))
    const placement = new Object3D()
    const color = new Color()
    let index = 0
    rows.forEach((row, r) => {
      let left = -7 * pitch
      row.forEach((width, c) => {
        placement.position.set(left + width * pitch / 2, height / 2, (r - 2) * pitch)
        placement.scale.x = width
        placement.updateMatrix()
        keys.setMatrixAt(index, placement.matrix)
        const accent = (r === 0 && c === 0) || (r === 2 && c === row.length - 1)
        let tone = '#33404b'
        if (mechanical) tone = accent ? '#de8651' : width > 1 || r === 0 ? '#738389' : '#e4ddc9'
        keys.setColorAt(index++, color.set(tone))
        left += width * pitch
      })
    })
    parent.add(keys)
  }

  const laptop = group(top, [-0.80, 0, 0.105], Math.PI / 9)
  box(laptop, [0.39, 0.017, 0.267], [0, 0.009, 0], alloy)
  box(laptop, [0.346, 0.004, 0.13], [0, 0.018, -0.039], graphite)
  keyboard(group(laptop, [0, 0.02, -0.039]), 0.023, 0.0045, false)
  box(laptop, [0.116, 0.002, 0.057], [0, 0.018, 0.073], finish('#9ca8ad', 0.46, 0.57))
  const lid = group(laptop, [0, 0.018, -0.122])
  lid.rotation.x = -0.28
  box(lid, [0.389, 0.24, 0.011], [0, 0.12, 0], graphite)
  face(lid, 0.37, 0.217, [0, 0.124, 0.006], displayMaterial('laptop'))

  const monitor = group(top, [-0.29, 0, -0.265], 0.055)
  box(monitor, [0.24, 0.018, 0.156], [0, 0.009, 0.008], alloy)
  box(monitor, [0.046, 0.22, 0.031], [0, 0.12, -0.011], alloy)
  const bezel = group(monitor, [0, 0.31, 0.014])
  bezel.rotation.x = -0.065
  box(bezel, [0.62, 0.367, 0.026], [0, 0, 0], graphite, 0.012)
  const monitorScreenAnchor = face(bezel, 0.598, 0.336375, [0, 0.004, 0.0135], displayMaterial('editor'))
  box(bezel, [0.008, 0.002, 0.002], [0.279, -0.174, 0.014], finish('#b4f4de', 0.45, 0, { emissive: '#72deb9' }))
  for (const [i, tint] of ['#f0bf6c', '#a2c6af'].entries()) {
    const paper = group(bezel, [-0.249 + i * 0.057, -0.173, 0.017])
    paper.rotation.z = i ? -0.09 : 0.05
    const geo = track(new PlaneGeometry(0.048, 0.045, 4, 5))
    const positions = geo.getAttribute('position')
    for (let n = 0; n < positions.count; n++) {
      const t = 0.5 - positions.getY(n) / 0.045
      positions.setXYZ(n, positions.getX(n), positions.getY(n) - 0.021, t * t * 0.01)
    }
    geo.computeVertexNormals()
    mesh(paper, geo, finish(tint, 0.91, 0, { side: DoubleSide }), [0, 0, 0])
  }

  const mat = finish('#ffffff', 0.93, 0.01, { map: track(createDeskWeaveTexture('mat', anisotropy)) })
  box(top, [0.94, 0.009, 0.48], [-0.18, 0.0045, 0.16], mat, 0.004)
  const board = group(top, [-0.14, 0.012, 0.138], -0.055)
  board.rotation.x = 0.045
  box(board, [0.396, 0.024, 0.156], [0, 0.012, 0], graphite)
  keyboard(group(board, [0, 0.024, -0.001]), 0.026, 0.013, true)
  const mouse = group(top, [0.168, 0.009, 0.189], -0.12)
  oval(mouse, [0.043, 0.027, 0.066], [0, 0.012, 0], alloy)
  box(mouse, [0.012, 0.004, 0.029], [0, 0.036, -0.019], rubber)
  oval(mouse, [0.005, 0.007, 0.012], [0, 0.038, -0.019], graphite)

  const cup = group(top, [-0.49, 0.009, 0.30], -0.3)
  cylinder(cup, 0.076, 0.077, 0.008, [0, 0.004, 0], finish('#af8457', 0.96))
  const ceramic = finish('#f3d6aa', 0.23, 0.05)
  const cupProfile = [[0, 0], [0.043, 0], [0.05, 0.012], [0.056, 0.098], [0.056, 0.106],
    [0.053, 0.108], [0.05, 0.105], [0.047, 0.027], [0, 0.021]]
  mesh(cup, track(new LatheGeometry(cupProfile.map(([r, h]) => new Vector2(r, h)), 32)), ceramic, [0, 0.008, 0])
  const handle = mesh(cup, track(new TorusGeometry(0.032, 0.008, 10, 24)), ceramic, [-0.057, 0.066, 0])
  handle.scale.x = 0.78
  mesh(cup, track(new CircleGeometry(0.05, 32)), finish('#fff0db', 0.34, 0, {
    map: track(createLatteTexture(anisotropy)),
  }), [0, 0.107, 0]).rotation.x = -Math.PI / 2

  const book = group(top, [0.515, 0, 0.302], -0.12)
  box(book, [0.367, 0.011, 0.263], [0, 0.0055, 0], enamel)
  for (const sign of [-1, 1]) {
    const width = 0.174
    box(book, [width, 0.02, 0.249], [sign * 0.088, 0.02, 0], ivory, 0.003)
    const page = track(new PlaneGeometry(width, 0.249, 20, 1))
    const verts = page.getAttribute('position')
    for (let i = 0; i < verts.count; i++) {
      const t = 0.5 + sign * verts.getX(i) / width
      verts.setZ(i, 0.005 * t + 0.016 * Math.sin(t * Math.PI))
    }
    page.computeVertexNormals()
    mesh(book, page, finish('#fff7e9', 0.94, 0, {
      map: track(createDeskPageTexture(sign < 0 ? 'left' : 'right', anisotropy)),
    }), [sign * width / 2, 0.031, 0]).rotation.x = -Math.PI / 2
  }
  const ribbon = track(new BufferGeometry())
  const ribbonPoints: number[] = []
  const ribbonIndices: number[] = []
  const fold = [[0.055, 0.033], [0.123, 0.033], [0.14, 0.014], [0.158, 0.002],
    [0.176, 0.002], [0.187, -0.006], [0.194, -0.043], [0.201, -0.105]]
  fold.forEach(([z, y], i) => {
    ribbonPoints.push(-0.007, y, z, 0.007, y, z)
    if (i) ribbonIndices.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1)
  })
  ribbon.setAttribute('position', new Float32BufferAttribute(ribbonPoints, 3))
  ribbon.setIndex(ribbonIndices)
  ribbon.computeVertexNormals()
  mesh(book, ribbon, finish('#a64234', 0.89, 0, { side: DoubleSide }), [0, 0, 0])
  const journal = group(top, [0.75, 0, -0.008], 0.19)
  box(journal, [0.161, 0.019, 0.213], [0, 0.01, 0], ivory)
  for (const y of [0.003, 0.022]) box(journal, [0.166, 0.005, 0.219], [0, y, 0], leather)
  box(journal, [0.013, 0.026, 0.221], [0.048, 0.013, 0], graphite, 0.002)
  const pen = group(top, [0.774, 0.007, 0.27], -0.24)
  rod(pen, [0, 0, -0.083], [0, 0, 0.064], 0.007, graphite)
  rod(pen, [0, 0, -0.066], [0, 0, -0.06], 0.008, brass)
  cylinder(pen, 0.001, 0.007, 0.022, [0, 0, 0.075], brass).rotation.x = Math.PI / 2

  const stand = group(top, [0.447, 0, -0.293], -0.10)
  box(stand, [0.30, 0.019, 0.201], [0, 0.0095, 0], walnut)
  rod(stand, [0, 0.019, -0.083], [0, 0.227, -0.05], 0.017, brass)
  const easel = group(stand, [0, 0.018, 0.068])
  easel.rotation.x = -0.42
  box(easel, [0.256, 0.351, 0.016], [0, 0.175, 0], walnut)
  const resumeEaselAnchor = face(easel, 0.226, 0.3195, [0, 0.175, 0.0086], ivory)
  box(easel, [0.251, 0.012, 0.03], [0, 0.009, 0.014], oak)
  box(easel, [0.088, 0.012, 0.019], [0, 0.34, 0.01], brass)

  const lamp = group(top, [0.985, 0, -0.243], 0.045)
  cylinder(lamp, 0.093, 0.099, 0.023, [0, 0.012, 0], enamel)
  const foot: XYZ = [0, 0.038, 0]
  const elbow: XYZ = [0.03, 0.255, -0.048]
  const head: XYZ = [-0.146, 0.373, 0.097]
  rod(lamp, foot, elbow, 0.012, enamel)
  rod(lamp, elbow, head, 0.011, enamel)
  rod(lamp, [0.015, 0.04, 0], [0.045, 0.252, -0.048], 0.005, brass)
  for (const pivot of [foot, elbow, head]) oval(lamp, [0.018, 0.018, 0.018], pivot, brass)
  const shade = group(lamp, head)
  shade.rotation.z = -0.49
  shade.rotation.x = -0.42
  const shell = track(new CylinderGeometry(0.033, 0.078, 0.089, 28, 1, true))
  mesh(shade, shell, enamel, [0, -0.046, 0])
  const lampShadeMat = finish('#ffdfaa', 0.38, 0.03, { emissive: '#ffc074', side: DoubleSide })
  const liner = mesh(shade, shell, lampShadeMat, [0, -0.0465, 0])
  liner.scale.set(0.96, 1, 0.96)
  oval(shade, [0.031, 0.027, 0.031], [0, -0.076, 0], lampShadeMat)
  const deskLampLight = track(new SpotLight('#ffbf7b', 0.5, 2.4, 0.95, 0.95, 1.4))
  shade.add(deskLampLight)
  deskLampLight.position.set(0, -0.099, 0)
  top.add(deskLampLight.target)
  deskLampLight.target.position.set(0.56, 0, 0.251)

  const plant = group(top, [1.015, 0, 0.139])
  const terra = finish('#b97654', 0.88)
  cylinder(plant, 0.057, 0.041, 0.081, [0, 0.041, 0], terra)
  cylinder(plant, 0.061, 0.061, 0.014, [0, 0.08, 0], terra)
  cylinder(plant, 0.052, 0.052, 0.006, [0, 0.086, 0], walnut)
  const sage = finish('#80a392', 0.76)
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.4
    const inner = i >= 8
    const rosette = group(plant, [0, inner ? 0.101 : 0.088, 0], angle)
    const leaf = oval(rosette, [0.017, 0.036, 0.014], [0, 0.013, inner ? 0.009 : 0.026], sage)
    leaf.rotation.x = inner ? 0.42 : 1.02
  }

  return { root, radio, radioGrilleMat, lamp, lampShadeMat, deskLampLight, monitorScreenAnchor, resumeEaselAnchor }
}
