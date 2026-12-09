import {
  CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh,
  LatheGeometry, Object3D, PlaneGeometry, PointLight, TorusGeometry, Vector2,
  type Mesh, type MeshToonMaterial,
} from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import { roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'
import { createLaptopScreenTexture } from './textures'

export interface DeskSurfaceAnchor {
  face: Mesh<PlaneGeometry, MeshToonMaterial>
  width: number
  height: number
}

export const deskDrawers = [
  { section: 'projects', label: '项目' },
  { section: 'resume', label: '简历' },
  { section: 'notes', label: '灵感' },
] as const

export function createDeskSetup(track: Track, finish: RoomFinish, maxAnisotropy = 8) {
  const root = new Group()
  // The desk's local +Z faces inward from the east window.
  root.position.set(3.07, 0, -0.15)
  root.scale.setScalar(1.2)
  root.rotation.y = -Math.PI / 2
  const { group, mesh, rounded, box, cylinder, rod, oval } = roomModel(track, finish)

  const wood = finish(roomPalette.wood)
  const oak = finish('#C89867')
  const brass = finish(roomPalette.brass)
  const paper = finish(roomPalette.paper)
  const ceramic = finish('#FFE5C6')
  const graphite = finish('#2E3540')
  const alloy = finish('#C5CDD2')
  const rubber = finish('#3A393D')
  const matSlate = finish('#3B4654')
  const teal = finish('#2F5D59')
  const terra = finish('#C4795B')
  const leather = finish('#9E5540')
  const creamKey = finish('#FFFFFF')

  const top = group(root, [0, 0.79, 0])
  box(top, [2.28, 0.065, 0.9], [0, -0.0325, 0], oak, 0.023)
  for (const z of [-0.33, 0.33]) {
    cylinder(root, 0.043, 0.026, 0.725, [-0.99, 0.363, z], wood)
  }
  rod(root, [-0.99, 0.25, -0.33], [-0.99, 0.25, 0.33], 0.022, wood)
  rod(root, [-0.99, 0.62, -0.33], [0.82, 0.62, -0.33], 0.024, wood)
  box(root, [0.49, 0.65, 0.68], [0.82, 0.397, 0], wood, 0.022)
  box(root, [0.44, 0.074, 0.58], [0.82, 0.037, 0], graphite)
  const surfaces = new Map<string, DeskSurfaceAnchor>()
  function addSurface(key: string, parent: Object3D, width: number, height: number, position: XYZ, material: MeshToonMaterial) {
    const face = mesh(parent, track(new PlaneGeometry(width, height)), material, position)
    face.userData.noOutline = true
    surfaces.set(key, { face, width, height })
  }

  deskDrawers.forEach(({ section }, index) => {
    const y = 0.602 - index * 0.211
    box(root, [0.46, 0.195, 0.026], [0.82, y, 0.35], oak, 0.009)
    box(root, [0.13, 0.014, 0.023], [0.82, y - 0.052, 0.373], brass)
    addSurface(`drawer-${section}`, root, 0.45, 0.185, [0.82, y, 0.364], oak)
  })

  // Hanging studio headphones under the front-left desk lip
  rod(root, [-0.88, 0.735, 0.39], [-0.88, 0.735, 0.475], 0.011, brass)
  const phones = group(root, [-0.88, 0.64, 0.47], -0.14)
  mesh(phones, track(new TorusGeometry(0.084, 0.011, 8, 26, Math.PI)), rubber, [0, 0.006, 0])
  for (const sign of [-1, 1]) {
    rod(phones, [sign * 0.084, 0.006, 0], [sign * 0.081, -0.048, 0], 0.0065, alloy)
    oval(phones, [0.022, 0.045, 0.033], [sign * 0.079, -0.058, 0], graphite)
    oval(phones, [0.012, 0.039, 0.03], [sign * 0.059, -0.058, 0], leather)
  }

  // Compact wood-slatted workstation PC tower on a low oak stand right beside the left edge of the desk
  const pcTower = group(root, [-1.27, 0, -0.08], 0.06)
  box(pcTower, [0.235, 0.024, 0.41], [0, 0.02, 0], oak, 0.008)
  for (const x of [-0.085, 0.085]) for (const z of [-0.16, 0.16]) {
    cylinder(pcTower, 0.014, 0.016, 0.022, [x, 0.042, z], brass)
  }
  box(pcTower, [0.205, 0.39, 0.385], [0, 0.245, 0], graphite, 0.016)
  box(pcTower, [0.176, 0.352, 0.014], [0, 0.245, 0.191], rubber, 0.006)
  for (let i = 0; i < 6; i++) {
    const sx = -0.068 + i * 0.0272
    box(pcTower, [0.015, 0.334, 0.014], [sx, 0.245, 0.199], wood, 0.004)
  }
  const pcLed = box(pcTower, [0.03, 0.005, 0.006], [0.05, 0.418, 0.194], finish('#FFB861', { style: 'flat' }), 0.002)
  pcLed.userData.noOutline = true

  // Reusable instanced keycap builder for laptop & mechanical keyboard
  function buildKeyboard(parent: Object3D, pitch: number, keyH: number, mechanical: boolean) {
    const rows = [
      Array<number>(14).fill(1),
      [1.5, ...Array<number>(11).fill(1), 1.5],
      [1.75, ...Array<number>(10).fill(1), 2.25],
      [2.25, ...Array<number>(9).fill(1), 2.75],
      [1.25, 1.25, 1.5, 6, 1, 1, 1, 1],
    ]
    const geo = rounded([pitch * 0.87, keyH, pitch * 0.85], keyH * 0.28)
    const keys = track(new InstancedMesh(geo, creamKey, rows.flat().length))
    const dummy = new Object3D()
    const col = new Color()
    let idx = 0
    rows.forEach((row, r) => {
      let left = -7 * pitch
      row.forEach((w, c) => {
        dummy.position.set(left + (w * pitch) / 2, keyH / 2, (r - 2) * pitch)
        dummy.scale.set(w, 1, 1)
        dummy.updateMatrix()
        keys.setMatrixAt(idx, dummy.matrix)
        const isAccent = (r === 0 && c === 0) || (r === 2 && c === row.length - 1)
        let hex = '#38434F'
        if (mechanical) hex = isAccent ? '#E0794B' : w > 1 || r === 0 ? '#73828E' : '#EFE6D2'
        keys.setColorAt(idx++, col.set(hex))
        left += w * pitch
      })
    })
    keys.instanceMatrix.needsUpdate = true
    if (keys.instanceColor) keys.instanceColor.needsUpdate = true
    parent.add(keys)
  }

  // Open laptop computer angled on the left side of the desk
  const laptop = group(top, [-0.89, 0, 0.09], 0.34)
  box(laptop, [0.375, 0.016, 0.255], [0, 0.008, 0], alloy, 0.006)
  box(laptop, [0.335, 0.004, 0.125], [0, 0.017, -0.036], graphite, 0.002)
  buildKeyboard(group(laptop, [0, 0.019, -0.036]), 0.022, 0.004, false)
  box(laptop, [0.11, 0.002, 0.056], [0, 0.017, 0.072], finish('#A9B3BA'), 0.001)
  const lid = group(laptop, [0, 0.017, -0.118])
  lid.rotation.x = -0.26
  box(lid, [0.374, 0.236, 0.011], [0, 0.118, 0], graphite, 0.005)
  const laptopScreenMat = finish('#FFFFFF', {
    map: track(createLaptopScreenTexture(maxAnisotropy)),
    style: 'flat',
  })
  const laptopScreen = mesh(lid, track(new PlaneGeometry(0.352, 0.212)), laptopScreenMat, [0, 0.12, 0.0065])
  laptopScreen.userData.noOutline = true

  // Project display, with its interactive surface registered to the bezel.
  const monitor = group(top, [-0.085, 0, -0.245], 0.04)
  box(monitor, [0.235, 0.016, 0.16], [0, 0.008, 0.01], alloy, 0.005)
  box(monitor, [0.048, 0.23, 0.032], [0, 0.125, -0.012], alloy, 0.006)
  const bezel = group(monitor, [0, 0.468, 0.016])
  bezel.rotation.x = -0.055
  const screenW = 1.17
  const screenH = 0.65
  const monitorFrame = box(bezel, [screenW + 0.036, screenH + 0.038, 0.026], [0, 0, 0], graphite, 0.011)
  monitorFrame.userData.paperBacking = true
  const screenBackingMat = finish('#1E2534', { style: 'flat' })
  addSurface('desk-projects', bezel, screenW, screenH, [0, 0.003, 0.014], screenBackingMat)

  const monLed = box(bezel, [0.012, 0.004, 0.003], [screenW / 2 - 0.035, -screenH / 2 - 0.009, 0.014], finish('#7EE2B8', { style: 'flat' }), 0.001)
  monLed.userData.noOutline = true
  for (const [i, tint] of (['#F5C776', '#A2CCA8'] as const).entries()) {
    const note = group(bezel, [-screenW / 2 + 0.05 + i * 0.06, -screenH / 2 - 0.008, 0.016])
    note.rotation.z = i ? -0.08 : 0.05
    const noteGeo = track(new PlaneGeometry(0.048, 0.045, 3, 4))
    const pos = noteGeo.getAttribute('position')
    for (let n = 0; n < pos.count; n++) {
      const t = 0.5 - pos.getY(n) / 0.045
      pos.setXYZ(n, pos.getX(n), pos.getY(n) - 0.021, t * t * 0.011)
    }
    noteGeo.computeVertexNormals()
    const sticky = mesh(note, noteGeo, finish(tint, { side: DoubleSide }), [0, 0, 0])
    sticky.userData.noOutline = true
  }

  // Desk mat, mechanical keyboard & wireless mouse
  box(top, [0.88, 0.008, 0.43], [-0.17, 0.004, 0.155], matSlate, 0.004)
  const kbGroup = group(top, [-0.21, 0.009, 0.14], -0.04)
  kbGroup.rotation.x = 0.045
  box(kbGroup, [0.382, 0.022, 0.148], [0, 0.011, 0], graphite, 0.006)
  buildKeyboard(group(kbGroup, [0, 0.022, -0.001]), 0.025, 0.012, true)

  const mouse = group(top, [0.115, 0.008, 0.175], -0.11)
  oval(mouse, [0.036, 0.022, 0.058], [0, 0.012, 0], alloy)
  oval(mouse, [0.0045, 0.006, 0.011], [0, 0.032, -0.016], rubber)

  // Mount the sheet on the solid wall past the right curtain, independently of the desk.
  const wallSheet = new Group()
  wallSheet.position.set(3.785, 1.73, 2.07)
  wallSheet.rotation.order = 'YXZ'
  wallSheet.rotation.set(0, -Math.PI / 2, -2 * Math.PI / 180)
  const sheetW = 0.85
  const sheetH = 1.05
  const backing = box(wallSheet, [sheetW, sheetH, 0.006], [0, 0, 0], paper, 0.002)
  backing.userData.paperBacking = true
  addSurface('desk-resume', wallSheet, sheetW, sheetH, [0, 0, 0.004], paper)

  // Hardcover notebook & brass pen
  const journal = group(top, [0.65, 0, 0.22], 0.16)
  box(journal, [0.165, 0.022, 0.22], [0, 0.011, 0], paper, 0.004)
  for (const y of [0.003, 0.023]) box(journal, [0.172, 0.005, 0.226], [0, y, 0], leather, 0.002)
  box(journal, [0.012, 0.027, 0.228], [0.046, 0.013, 0], brass, 0.002)
  const pen = group(top, [0.79, 0.007, 0.23], -0.22)
  rod(pen, [0, 0, -0.075], [0, 0, 0.06], 0.0055, graphite)
  cylinder(pen, 0.001, 0.0055, 0.018, [0, 0, 0.069], brass).rotation.x = Math.PI / 2

  // Articulated brass & deep-teal desk lamp on the right rear
  const deskLamp = group(top, [0.91, 0, -0.21], -0.15)
  cylinder(deskLamp, 0.088, 0.096, 0.022, [0, 0.011, 0], teal)
  const lampFoot: XYZ = [0, 0.032, 0]
  const lampElbow: XYZ = [0.04, 0.25, -0.045]
  const lampHead: XYZ = [-0.135, 0.385, 0.085]
  rod(deskLamp, lampFoot, lampElbow, 0.011, teal)
  rod(deskLamp, lampElbow, lampHead, 0.01, teal)
  for (const pivot of [lampFoot, lampElbow, lampHead]) oval(deskLamp, [0.016, 0.016, 0.016], pivot, brass)
  const lampShade = group(deskLamp, lampHead)
  lampShade.rotation.z = -0.46
  lampShade.rotation.x = -0.38
  const deskLampShadeMat = finish('#2F5D59', { emissive: '#FFAF54', emissiveIntensity: 0 })
  deskLampShadeMat.userData.lampEmissive = true
  mesh(lampShade, track(new CylinderGeometry(0.032, 0.078, 0.09, 24, 1, true)), deskLampShadeMat, [0, -0.045, 0])
  const bulbMat = finish('#FFE2AA', { style: 'flat', side: DoubleSide })
  bulbMat.userData.lampEmissive = true
  oval(lampShade, [0.032, 0.028, 0.032], [0, -0.072, 0], bulbMat)
  const deskLampLight = track(new PointLight('#FFBD70', 1.1, 3.6, 1.55))
  deskLampLight.position.set(-0.10, -0.14, 0.06)
  lampShade.add(deskLampLight)

  // Small terracotta succulent pot on the front-right corner
  const miniPlant = group(top, [0.95, 0, 0.16])
  cylinder(miniPlant, 0.052, 0.038, 0.076, [0, 0.038, 0], terra)
  cylinder(miniPlant, 0.056, 0.056, 0.013, [0, 0.074, 0], terra)
  const sage = finish('#78A885')
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4
    const inner = i >= 6
    const rosette = group(miniPlant, [0, inner ? 0.092 : 0.081, 0], a)
    const leaf = oval(rosette, [0.016, 0.032, 0.013], [0, 0.012, inner ? 0.008 : 0.022], sage)
    leaf.rotation.x = inner ? 0.42 : 0.98
  }

  // Warm ceramic coffee mug with brush glint beside the desk mat
  const cup = group(top, [0.39, 0, 0.11], 0.35)
  cylinder(cup, 0.072, 0.074, 0.008, [0, 0.004, 0], wood)
  const profile = [
    [0, 0], [0.043, 0], [0.05, 0.012], [0.056, 0.106], [0.05, 0.108],
    [0.046, 0.027], [0, 0.021],
  ].map(([r, y]) => new Vector2(r, y))
  mesh(cup, track(new LatheGeometry(profile, 32)), ceramic, [0, 0.008, 0])
  mesh(cup, track(new TorusGeometry(0.031, 0.008, 10, 24)), ceramic, [0.058, 0.068, 0])
  const coffee = finish('#A96740')
  cylinder(cup, 0.05, 0.05, 0.003, [0, 0.101, 0], coffee)

  const glintShape = track(new CircleGeometry(1, 16))
  const points = glintShape.getAttribute('position')
  for (let i = 0; i < points.count; i++) {
    const height = 0.071 + 0.017 * points.getY(i)
    const angle = -0.31 + 0.13 * points.getX(i) + 0.05 * points.getY(i)
    const radius = 0.051 + (height - 0.02) * (0.006 / 0.094)
    points.setXYZ(i, Math.sin(angle) * radius, height, Math.cos(angle) * radius)
  }
  glintShape.computeVertexNormals()
  const cupGlint = mesh(cup, glintShape, finish('#FFFFFF', { style: 'flat' }), [0, 0, 0])
  cupGlint.userData.noOutline = true

  return { root, wallSheet, surfaces, cupGlint, deskLampLight, deskLampShadeMat, deskLampBulbMat: bulbMat }
}
