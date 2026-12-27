import {
  Color, DoubleSide, Group, InstancedMesh, CatmullRomCurve3, TubeGeometry, Vector3,
  LatheGeometry, Object3D, PlaneGeometry, PointLight, TorusGeometry, Vector2,
  type Mesh, type MeshToonMaterial,
} from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import { textileTexture } from './textilePatterns'
import { roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

export interface DeskSurfaceAnchor {
  face: Mesh<PlaneGeometry, MeshToonMaterial>
  width: number
  height: number
}

// Shared with the first layout of the CSS panels, before the model is ready.
export const deskScreen = { width: 1.28, height: 0.72 }
export const resumeSheet = { width: 0.85, height: 1.05 }

export const deskDrawers = [
  { section: 'projects', label: '项目' },
  { section: 'resume', label: '简历' },
  { section: 'notes', label: '灵感' },
] as const

export function* createDeskSetup(track: Track, finish: RoomFinish, maxAnisotropy = 8) {
  const root = new Group()
  root.userData.staticFurniture = true
  // The desk's local +Z faces inward from the east window.
  root.position.set(3.07, 0, -0.15)
  root.scale.setScalar(1.2)
  root.rotation.y = -Math.PI / 2
  const { group, mesh, rounded, box, cylinder, rod, oval } = roomModel(track, finish, true)

  const wood = finish(roomPalette.wood)
  const oak = finish('#DCA76A')
  const honey = finish('#F2B977')
  const brass = finish(roomPalette.brass)
  const paper = finish(roomPalette.paper)
  const graphite = finish('#2E3540')
  const alloy = finish('#C5CDD2')
  const rubber = finish('#3A393D')
  const matSlate = finish('#337B68')
  const cream = finish('#FFF0C9', { emissive: '#FFDA9C', emissiveIntensity: 0.17 })
  const butter = finish('#D9A05F')
  const tomato = finish('#E95739')
  const mint = finish('#5AAB82')
  function cable(parent: Object3D, path: XYZ[], radius: number, color = rubber) {
    const curve = new CatmullRomCurve3(path.map(p => new Vector3(...p)))
    mesh(parent, track(new TubeGeometry(curve, 16, radius, 6)), color, [0, 0, 0]).userData.noOutline = true
  }
  const teal = finish('#2F5D59')
  const leather = finish('#9E5540')
  const creamKey = finish('#FFFFFF')

  const top = group(root, [0, 0.79, 0])
  const deskMat = group(top, [0, 0, 0.162])
  const journal = group(top, [-0.831, 0.001, 0.236], 0.38)
  const speakerX = 0.818
  const speakerZ = -0.11
  const deskLamp = group(top, [1.032, 0.001, -0.19], -0.15)
  box(top, [2.28, 0.079, 0.9], [0, -0.0395, 0], honey, 0.024)
  box(top, [2.24, 0.013, 0.872], [0, -0.073, 0], wood, 0.006)
  const grain = track(textileTexture(1536, 600, maxAnisotropy, ctx => {
    ctx.fillStyle = '#F6C481'
    ctx.fillRect(0, 0, 1536, 600)
    for (let i = 0; i < 38; i++) {
      const y = i * 16
      ctx.strokeStyle = i % 3 ? '#A5663020' : '#FFF0BB55'
      ctx.lineWidth = 1 + i % 5 * 0.65
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(370, y + 14 * Math.cos(i * 0.26), 810, y + 24 * Math.sin(i * 0.29), 1536, y)
      ctx.stroke()
    }
    // Contact shadows use the same local X/Z coordinates as the objects.
    ctx.translate(768, 300)
    ctx.scale(1536 / 2.238, 600 / 0.858)
    ctx.filter = 'blur(11px)'
    ctx.fillStyle = '#813F2070'
    for (const [x, z, w, d] of [
      [0, -0.2, 0.44, 0.21],
      [-speakerX, speakerZ, 0.21, 0.2],
      [speakerX, speakerZ, 0.21, 0.2],
      [deskMat.position.x, deskMat.position.z, 1.05, 0.45],
    ]) {
      ctx.fillRect(x - w / 2, z - d / 2, w, d)
    }
    ctx.beginPath()
    ctx.arc(deskLamp.position.x, deskLamp.position.z, 0.096, 0, 2 * Math.PI)
    ctx.fill()
    ctx.translate(journal.position.x, journal.position.z)
    ctx.rotate(-journal.rotation.y)
    ctx.fillRect(-0.118, -0.125, 0.242, 0.26)
  }))
  const surface = mesh(top, track(new PlaneGeometry(2.238, 0.858)), finish('#FFFFFF', {
    map: grain, emissiveMap: grain, emissive: '#FFF1C8', emissiveIntensity: 0.08,
  }), [0, 0.0005, 0])
  surface.rotation.x = -Math.PI / 2
  surface.receiveShadow = true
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
    face.userData.surface = true
    surfaces.set(key, { face, width, height })
  }

  deskDrawers.forEach(({ section }, index) => {
    const y = 0.602 - index * 0.211
    box(root, [0.46, 0.195, 0.026], [0.82, y, 0.35], oak, 0.009)
    box(root, [0.13, 0.014, 0.023], [0.82, y - 0.052, 0.373], brass)
    addSurface(`drawer-${section}`, root, 0.45, 0.185, [0.82, y, 0.364], oak)
  })

  yield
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

  function buildKeyboard(parent: Object3D) {
    const pitch = 0.035
    const keyH = 0.019
    const rows = [
      Array<number>(14).fill(1),
      [1.5, ...Array<number>(11).fill(1), 1.5],
      [1.75, ...Array<number>(10).fill(1), 2.25],
      [2.25, ...Array<number>(9).fill(1), 2.75],
      [1.25, 1.25, 1.5, 6, 1, 1, 1, 1],
    ]
    const geo = rounded([pitch * 0.83, keyH, pitch * 0.84], keyH * 0.24)
    // One transparent legends sheet for all key tops, never one draw per glyph.
    const legends = ['•1234567890−=←', '⇥QWERTYUIOP[]', '⇪ASDFGHJKL;↵', '↑ZXCVBNM,./↑', '◦◦◦ ‹↓›◦']
    const labelMap = track(textileTexture(896, 320, maxAnisotropy, ctx => {
      ctx.fillStyle = '#523829'
      ctx.font = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      rows.forEach((row, r) => {
        let left = 0
        row.forEach((units, c) => {
          ctx.fillText(legends[r][c] ?? '', (left + units / 2) * 64, (r + 0.5) * 64)
          left += units
        })
      })
    }))
    const labels = mesh(parent, track(new PlaneGeometry(14 * pitch, 5 * pitch)),
      finish('#FFFFFF', { map: labelMap, transparent: true, depthWrite: false }), [0, keyH + 0.0006, 0])
    labels.rotation.x = -Math.PI / 2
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
        const hex = isAccent ? '#F1492E' : w === 6 ? '#FFC22F' : w > 1 ? '#69BB94' : '#FFF3D4'
        keys.setColorAt(idx++, col.set(hex))
        left += w * pitch
      })
    })
    keys.instanceMatrix.needsUpdate = true
    if (keys.instanceColor) keys.instanceColor.needsUpdate = true
    parent.add(keys)
  }

  yield
  // Rounded ABS case, recessed glass, weighted foot and a separate rear shell.
  const monitor = group(top, [0, 0.001, -0.242], 0.025)
  box(monitor, [0.438, 0.022, 0.213], [0, 0.012, 0.033], butter, 0.01)
  box(monitor, [0.43, 0.036, 0.21], [0, 0.03, 0.033], cream, 0.017)
  box(monitor, [0.145, 0.27, 0.089], [0, 0.161, -0.013], butter, 0.03)
  box(monitor, [0.116, 0.262, 0.073], [0, 0.161, 0.006], cream, 0.024)
  cable(monitor, [[-0.04, 0.21, -0.09], [-0.09, 0.025, -0.14], [-0.18, 0.008, -0.18], [-0.2, 0.008, -0.23], [-0.2, -0.21, -0.23]], 0.008)
  const bezel = group(monitor, [0, 0.568, 0.009])
  bezel.rotation.x = -0.044
  const { width: screenW, height: screenH } = deskScreen
  box(bezel, [1.31, 0.796, 0.125], [0, -0.014, -0.056], butter, 0.061)
  box(bezel, [1.394, 0.872, 0.133], [0, -0.019, 0], cream, 0.065).userData.paperBacking = true
  box(bezel, [1.308, 0.75, 0.052], [0, 0, 0.047], finish('#4A3629'), 0.025).userData.noOutline = true
  addSurface('desk-projects', bezel, screenW, screenH, [0, 0, 0.074], finish('#412F26', { style: 'flat' }))
  for (let i = 0; i < 7; i++) {
    const slit = box(bezel, [0.008, 0.026, 0.003], [-0.576 + i * 0.018, -0.402, 0.066], wood, 0.001)
    slit.rotation.z = -0.24
  }
  const badge = track(textileTexture(384, 112, maxAnisotropy, ctx => {
    ctx.font = 'bold italic 100px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#664427'
    ctx.fillText('Ethan', 192, 90)
  }))
  mesh(bezel, track(new PlaneGeometry(0.163, 0.048)), finish('#FFFFFF', { map: badge, transparent: true, depthWrite: false }), [0, -0.401, 0.068])
  box(bezel, [0.056, 0.026, 0.014], [0.568, -0.4, 0.069], tomato, 0.006)
  box(bezel, [0.033, 0.013, 0.006], [0.49, -0.4, 0.069], finish('#60D488', { style: 'flat' }), 0.003)

  yield
  // Matched two-way speakers with a recessed woofer, woven baffle and brass trim.
  const grille = track(textileTexture(128, 224, maxAnisotropy, ctx => {
    ctx.fillStyle = '#F3CD89'
    ctx.fillRect(0, 0, 128, 224)
    ctx.fillStyle = '#99632F66'
    for (let y = 0; y < 224; y += 5) for (let x = 0; x < 128; x += 5) ctx.fillRect(x, y, 2, 3)
  }))
  const baffle = finish('#FFFFFF', { map: grille })
  for (const side of [-1, 1]) {
    const speaker = group(top, [side * speakerX, 0.001, speakerZ], -side * 0.105)
    box(speaker, [0.182, 0.023, 0.171], [0, 0.012, 0], rubber, 0.009)
    box(speaker, [0.205, 0.355, 0.19], [0, 0.195, 0], oak, 0.022)
    box(speaker, [0.178, 0.329, 0.013], [0, 0.195, 0.094], wood, 0.006)
    mesh(speaker, track(new PlaneGeometry(0.164, 0.314)), baffle, [0, 0.195, 0.101])
    for (const [y, r] of [[0.165, 0.072], [0.291, 0.036]]) {
      cylinder(speaker, r, r, 0.012, [0, y, 0.105], rubber).rotation.x = Math.PI / 2
      mesh(speaker, track(new TorusGeometry(r * 0.83, 0.006, 6, 28)), graphite, [0, y, 0.115])
      cylinder(speaker, r * 0.75, r * 0.41, 0.014, [0, y, 0.106], finish('#5A5351')).rotation.x = Math.PI / 2
      oval(speaker, [r * 0.36, r * 0.36, 0.013], [0, y, 0.114], butter)
    }
    for (const x of [-0.038, 0.038]) cylinder(speaker, 0.012, 0.014, 0.022, [x, 0.064, 0.11], brass).rotation.x = Math.PI / 2
  }

  box(deskMat, [1.05, 0.012, 0.45], [0, 0.007, 0], matSlate, 0.006)
  const stitches = track(textileTexture(1024, 448, maxAnisotropy, ctx => {
    ctx.fillStyle = '#337D6D'
    ctx.fillRect(0, 0, 1024, 448)
    ctx.strokeStyle = '#B6D6AA'
    ctx.lineWidth = 3
    ctx.setLineDash([8, 5])
    ctx.beginPath()
    ctx.roundRect(8, 8, 1008, 432, 21)
    ctx.stroke()
    ctx.fillStyle = '#133829AA'
    ctx.filter = 'blur(12px)'
    ctx.fillRect(142, 123, 512, 187)
    ctx.beginPath()
    ctx.ellipse(804, 244, 66, 89, 0, 0, 2 * Math.PI)
    ctx.fill()
  }))
  mesh(deskMat, track(new PlaneGeometry(1.042, 0.442)), finish('#FFFFFF', { map: stitches }), [0, 0.0134, 0]).rotation.x = -Math.PI / 2
  yield
  const kbGroup = group(deskMat, [-0.125, 0.025, -0.011], -0.04)
  kbGroup.rotation.x = 0.143
  box(kbGroup, [0.534, 0.032, 0.209], [0, 0.016, 0], cream, 0.014)
  box(kbGroup, [0.504, 0.013, 0.184], [0, 0.029, 0], wood, 0.006)
  box(kbGroup, [0.46, 0.022, 0.027], [0, -0.011, -0.079], rubber)
  buildKeyboard(group(kbGroup, [0, 0.035, -0.001]))
  const mouse = group(deskMat, [0.297, 0.014, 0.021], -0.14)
  oval(mouse, [0.056, 0.011, 0.086], [0, 0.011, 0], butter)
  oval(mouse, [0.057, 0.038, 0.086], [0, 0.018, 0], cream)
  cable(mouse, [[0, 0.023, -0.086], [0, 0.044, -0.064], [0, 0.055, -0.026], [0, 0.056, 0.004]], 0.0018)
  oval(mouse, [0.009, 0.012, 0.021], [0, 0.054, -0.026], tomato)

  // Mount the sheet on the solid wall past the right curtain, independently of the desk.
  const wallSheet = new Group()
  wallSheet.position.set(3.785, 1.73, 2.07)
  wallSheet.rotation.order = 'YXZ'
  wallSheet.rotation.set(0, -Math.PI / 2, -2 * Math.PI / 180)
  const { width: sheetW, height: sheetH } = resumeSheet
  const backing = box(wallSheet, [sheetW, sheetH, 0.006], [0, 0, 0], paper, 0.002)
  backing.userData.paperBacking = true
  addSurface('desk-resume', wallSheet, sheetW, sheetH, [0, 0, 0.004], paper)

  // The pen and paper label follow the angle of the red notebook.
  box(journal, [0.23, 0.021, 0.248], [0, 0.016, 0], cream, 0.004)
  for (const y of [0.003, 0.029]) box(journal, [0.24, 0.006, 0.258], [0, y, 0], tomato, 0.003)
  box(journal, [0.019, 0.033, 0.258], [-0.112, 0.0165, 0], finish('#BB3C30'), 0.006)
  box(journal, [0.125, 0.002, 0.068], [0.01, 0.033, -0.052], cream, 0.001).userData.noOutline = true
  box(journal, [0.104, 0.001, 0.004], [0.01, 0.034, -0.045], leather).userData.noOutline = true
  const pen = group(journal, [0.153, 0.006, 0.009], -0.053)
  rod(pen, [0, 0, -0.075], [0, 0, 0.06], 0.0055, graphite)
  cylinder(pen, 0.001, 0.0055, 0.018, [0, 0, 0.069], brass).rotation.x = Math.PI / 2

  yield
  // Articulated brass & deep-teal desk lamp on the right rear
  cylinder(deskLamp, 0.088, 0.096, 0.022, [0, 0.011, 0], teal)
  const lampFoot: XYZ = [0, 0.032, 0]
  const lampElbow: XYZ = [0.06, 0.353, -0.045]
  const lampArm = group(deskLamp, lampElbow)
  const lampHead: XYZ = [-0.14, 0.217, 0.172]
  cylinder(deskLamp, 0.071, 0.086, 0.015, [0, 0.027, 0], mint)
  cylinder(deskLamp, 0.012, 0.014, 0.017, [0.034, 0.041, 0.033], tomato)
  cable(deskLamp, [[0.015, 0.03, 0], [0.103, 0.313, -0.022], [0.074, 0.352, -0.045]], 0.004)
  cable(lampArm, [[0.014, 0, 0], [-0.028, 0.087, 0.078], lampHead], 0.004)
  rod(deskLamp, lampFoot, lampElbow, 0.011, teal)
  rod(lampArm, [0, 0, 0], lampHead, 0.013, teal)
  oval(lampArm, [0.025, 0.025, 0.025], lampHead, brass)
  for (const pivot of [lampFoot, lampElbow]) oval(deskLamp, [0.025, 0.025, 0.025], pivot, brass)
  const lampShade = group(lampArm, lampHead)
  lampShade.rotation.z = -0.46
  lampShade.rotation.x = -0.38
  const deskLampShadeMat = finish('#16745F', { side: DoubleSide, emissive: '#864820', emissiveIntensity: 0 })
  deskLampShadeMat.userData.lampEmissive = true
  const shadeProfile = [[0.109, -0.115], [0.108, -0.09], [0.091, -0.051], [0.065, -0.021], [0.032, -0.009], [0, -0.008]]
  mesh(lampShade, track(new LatheGeometry(shadeProfile.map(([r, y]) => new Vector2(r, y)), 32)), deskLampShadeMat, [0, 0, 0])
  cylinder(lampShade, 0.031, 0.032, 0.042, [0, 0.007, 0], brass)
  mesh(lampShade, track(new TorusGeometry(0.109, 0.006, 6, 32)), mint, [0, -0.115, 0]).rotation.x = Math.PI / 2
  const bulbMat = finish('#FFE2AA', { style: 'flat', side: DoubleSide })
  bulbMat.userData.lampEmissive = true
  oval(lampShade, [0.094, 0.026, 0.094], [0, -0.106, 0], bulbMat)
  const deskLampLight = track(new PointLight('#FFBD70', 1.1, 3.6, 1.55))
  deskLampLight.position.set(-0.03, -0.215, 0.138)
  lampShade.add(deskLampLight)

  function tiltLamp(t: number) {
    lampArm.rotation.x = 0.47 * t
    lampArm.rotation.y = -0.14 * t
    lampShade.rotation.x = -0.38 - 0.32 * t
    lampShade.rotation.z = -0.46 + 0.26 * t
  }

  return { root, wallSheet, surfaces, deskLamp, tiltLamp, deskLampLight, deskLampShadeMat, deskLampBulbMat: bulbMat }
}
