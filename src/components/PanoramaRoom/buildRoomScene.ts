import {
  AmbientLight,
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
} from 'three'
import { lightingThemes, type TimePeriod } from '../../config/roomZones'
import type { CompanionMood } from '../../services/companionApi'
import {
  createCorkboardTexture,
  createFluffyRugTexture,
  createGlobeTexture,
  createOakFloorTexture,
  createPlaidFabricTexture,
  createPlasterWallTexture,
  createSoftGlowDotTexture,
  createSunbeamStripeTexture,
  createWindowBackdropTexture,
} from './textures'

export type InteractivePropId = 'lamp' | 'cat-lamp' | 'radio' | 'globe' | 'guitar' | 'companion'

export interface PropHit {
  id: InteractivePropId
  label: string
}

export interface BuiltRoomScene {
  scene: Scene
  interactiveMeshes: Mesh[]
  setTimePeriod: (period: TimePeriod) => void
  setCompanionMood: (mood: CompanionMood) => void
  spinGlobe: () => void
  pluckGuitar: () => void
  pulseRadio: (playing: boolean) => void
  nudgeCompanion: () => void
  tick: (dt: number, elapsed: number) => boolean
  dispose: () => void
}

export const ROOM_SIZE = {
  width: 7.6,
  height: 3.4,
  depth: 7.6,
  eyeY: 1.5,
} as const

function tagInteractive(root: Object3D, id: InteractivePropId, label: string, bucket: Mesh[]) {
  root.traverse((node) => {
    if (node instanceof Mesh) {
      node.userData.interactiveId = id
      node.userData.interactiveLabel = label
      bucket.push(node)
    }
  })
}

export function buildRoomScene(maxAnisotropy = 8): BuiltRoomScene {
  const scene = new Scene()
  scene.background = new Color('#dce4f2')

  const disposables: Array<{ dispose: () => void }> = []
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item)
    return item
  }

  const interactiveMeshes: Mesh[] = []

  // Core hand-painted textures
  const wallTex = track(createPlasterWallTexture(maxAnisotropy))
  const floorTex = track(createOakFloorTexture(maxAnisotropy))
  const rugTex = track(createFluffyRugTexture(maxAnisotropy))
  const plaidTex = track(createPlaidFabricTexture(maxAnisotropy))
  const corkTex = track(createCorkboardTexture(maxAnisotropy))
  const globeTex = track(createGlobeTexture(maxAnisotropy))
  const sunStripeTex = track(createSunbeamStripeTexture(maxAnisotropy))

  const skyTextures: Record<TimePeriod, Texture> = {
    morning: track(createWindowBackdropTexture('morning', maxAnisotropy)),
    afternoon: track(createWindowBackdropTexture('afternoon', maxAnisotropy)),
    night: track(createWindowBackdropTexture('night', maxAnisotropy)),
  }

  // Shared fresh anime materials
  const wallMat = track(new MeshStandardMaterial({ map: wallTex, color: '#e5dfd8', roughness: 0.92, metalness: 0.02 }))
  const ceilingMat = track(new MeshStandardMaterial({ color: '#f5efe6', roughness: 0.96, metalness: 0 }))
  const floorMat = track(new MeshStandardMaterial({ map: floorTex, color: '#e6caa8', roughness: 0.82, metalness: 0.04 }))
  const oakMat = track(new MeshStandardMaterial({ color: '#cfa06e', roughness: 0.76, metalness: 0.05 }))
  const warmWoodMat = track(new MeshStandardMaterial({ color: '#b47f4d', roughness: 0.72, metalness: 0.06 }))
  const creamWoodMat = track(new MeshStandardMaterial({ color: '#f3ede2', roughness: 0.84, metalness: 0.02 }))
  const slateIronMat = track(new MeshStandardMaterial({ color: '#455066', roughness: 0.58, metalness: 0.32 }))
  const brassMat = track(new MeshStandardMaterial({ color: '#deb05b', roughness: 0.38, metalness: 0.62 }))
  const sofaBlueMat = track(new MeshStandardMaterial({ color: '#6f89b3', roughness: 0.88, metalness: 0.02 }))
  const sofaDarkBlueMat = track(new MeshStandardMaterial({ color: '#5d77a1', roughness: 0.9, metalness: 0.02 }))
  const creamFabricMat = track(new MeshStandardMaterial({ color: '#f8eedc', roughness: 0.92, metalness: 0.01 }))
  const plaidMat = track(new MeshStandardMaterial({ map: plaidTex, roughness: 0.9, metalness: 0.01 }))
  const leafMat = track(new MeshStandardMaterial({ color: '#6ea85b', roughness: 0.74, metalness: 0.02, side: DoubleSide }))
  const leafDarkMat = track(new MeshStandardMaterial({ color: '#4f8946', roughness: 0.76, metalness: 0.02, side: DoubleSide }))
  const powderBlueMat = track(new MeshStandardMaterial({ color: '#8ba4c7', roughness: 0.62, metalness: 0.18 }))

  const { width: W, height: H, depth: D } = ROOM_SIZE
  const halfW = W / 2
  const halfD = D / 2

  // ── 1. Room Architectural Shell ──
  const floor = new Mesh(track(new PlaneGeometry(W, D)), floorMat)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const ceiling = new Mesh(track(new PlaneGeometry(W, D)), ceilingMat)
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = H
  scene.add(ceiling)

  // North (-Z), South (+Z), West (-X) solid walls
  const northWall = new Mesh(track(new PlaneGeometry(W, H)), wallMat)
  northWall.position.set(0, H / 2, -halfD)
  scene.add(northWall)

  const southWall = new Mesh(track(new PlaneGeometry(W, H)), wallMat)
  southWall.rotation.y = Math.PI
  southWall.position.set(0, H / 2, halfD)
  scene.add(southWall)

  const westWall = new Mesh(track(new PlaneGeometry(D, H)), wallMat)
  westWall.rotation.y = Math.PI / 2
  westWall.position.set(-halfW, H / 2, 0)
  scene.add(westWall)

  // East (+X) wall with large sunlit window cutout (window: z in [-1.55, 1.25], y in [1.18, 2.78])
  const winZMin = -1.55
  const winZMax = 1.25
  const winYMin = 1.18
  const winYMax = 2.78
  const winW = winZMax - winZMin
  const winH = winYMax - winYMin
  const winZCenter = (winZMin + winZMax) / 2
  const winYCenter = (winYMin + winYMax) / 2

  const addEastWallPiece = (pieceW: number, pieceH: number, zCenter: number, yCenter: number) => {
    const piece = new Mesh(track(new PlaneGeometry(pieceW, pieceH)), wallMat)
    piece.rotation.y = -Math.PI / 2
    piece.position.set(halfW, yCenter, zCenter)
    scene.add(piece)
  }
  // Bottom apron, top header, left jamb (-Z side), right jamb (+Z side)
  addEastWallPiece(D, winYMin, 0, winYMin / 2)
  addEastWallPiece(D, H - winYMax, 0, winYMax + (H - winYMax) / 2)
  addEastWallPiece(winZMin - -halfD, winH, (-halfD + winZMin) / 2, winYCenter)
  addEastWallPiece(halfD - winZMax, winH, (winZMax + halfD) / 2, winYCenter)

  // Outdoor Anime Cityscape Backdrop Plane beyond East window
  const skyPlaneMat = track(new MeshBasicMaterial({ map: skyTextures.afternoon }))
  const skyPlane = new Mesh(track(new PlaneGeometry(6.8, 3.5)), skyPlaneMat)
  skyPlane.rotation.y = -Math.PI / 2
  skyPlane.position.set(halfW + 0.95, 1.98, winZCenter)
  scene.add(skyPlane)

  // Window wooden frame, sill, mullions & Venetian blinds
  const windowGroup = new Group()
  const frameDepth = 0.14
  const sill = new Mesh(track(new BoxGeometry(0.24, 0.06, winW + 0.18)), oakMat)
  sill.position.set(halfW - 0.06, winYMin - 0.02, winZCenter)
  windowGroup.add(sill)

  const topFrame = new Mesh(track(new BoxGeometry(frameDepth, 0.08, winW + 0.12)), warmWoodMat)
  topFrame.position.set(halfW - 0.02, winYMax + 0.02, winZCenter)
  windowGroup.add(topFrame)

  for (const zPos of [winZMin - 0.03, winZCenter, winZMax + 0.03]) {
    const mullion = new Mesh(track(new BoxGeometry(0.08, winH + 0.06, 0.06)), warmWoodMat)
    mullion.position.set(halfW - 0.01, winYCenter, zPos)
    windowGroup.add(mullion)
  }
  // Venetian blinds on top 44% of window
  const blindSlats = 12
  for (let i = 0; i < blindSlats; i++) {
    const slat = new Mesh(track(new BoxGeometry(0.035, 0.012, winW - 0.04)), creamWoodMat)
    slat.position.set(halfW - 0.04, winYMax - 0.08 - i * 0.052, winZCenter)
    slat.rotation.z = 0.35
    windowGroup.add(slat)
  }
  scene.add(windowGroup)

  // Fluffy Cream Circular Rug + Soft Floor Contact Shadows
  const rug = new Mesh(
    track(new PlaneGeometry(3.85, 3.85)),
    track(
      new MeshStandardMaterial({
        map: rugTex,
        transparent: true,
        roughness: 0.96,
        metalness: 0,
        depthWrite: false,
      }),
    ),
  )
  rug.rotation.x = -Math.PI / 2
  rug.position.set(-0.15, 0.012, -0.85)
  scene.add(rug)

  // Diagonal Venetian-blind sunbeam light patches (North wall + oak floor)
  const wallSunPatchMat = track(
    new MeshBasicMaterial({
      map: sunStripeTex,
      color: '#ffd894',
      transparent: true,
      opacity: 0.52,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  )
  const wallSunPatch = new Mesh(track(new PlaneGeometry(2.9, 1.95)), wallSunPatchMat)
  wallSunPatch.position.set(1.75, 1.92, -halfD + 0.012)
  scene.add(wallSunPatch)

  const floorSunPatchMat = track(
    new MeshBasicMaterial({
      map: sunStripeTex,
      color: '#ffd894',
      transparent: true,
      opacity: 0.42,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  )
  const floorSunPatch = new Mesh(track(new PlaneGeometry(3.2, 2.4)), floorSunPatchMat)
  floorSunPatch.rotation.x = -Math.PI / 2
  floorSunPatch.rotation.z = -0.35
  floorSunPatch.position.set(1.55, 0.016, -0.55)
  scene.add(floorSunPatch)

  // ── 2. North Zone (Yaw 0°): Cozy Blue Sofa + Picture Frame Backings + Floating Shelf & Pothos ──
  const sofaGroup = new Group()
  sofaGroup.position.set(0, 0, -3.12)

  // Wooden sofa feet
  for (const [fx, fz] of [
    [-1.08, -0.34],
    [1.08, -0.34],
    [-1.08, 0.34],
    [1.08, 0.34],
  ]) {
    const leg = new Mesh(track(new CylinderGeometry(0.036, 0.026, 0.12, 12)), warmWoodMat)
    leg.position.set(fx, 0.06, fz)
    sofaGroup.add(leg)
  }
  const sofaBase = new Mesh(track(new BoxGeometry(2.38, 0.24, 0.86)), sofaDarkBlueMat)
  sofaBase.position.set(0, 0.22, 0)
  sofaGroup.add(sofaBase)

  for (const sx of [-0.54, 0.54]) {
    const seat = new Mesh(track(new BoxGeometry(1.05, 0.18, 0.76)), sofaBlueMat)
    seat.position.set(sx, 0.42, 0.03)
    sofaGroup.add(seat)

    const back = new Mesh(track(new BoxGeometry(1.05, 0.52, 0.22)), sofaBlueMat)
    back.position.set(sx, 0.74, -0.29)
    back.rotation.x = 0.08
    sofaGroup.add(back)
  }
  for (const ax of [-1.14, 1.14]) {
    const arm = new Mesh(track(new BoxGeometry(0.18, 0.54, 0.84)), sofaDarkBlueMat)
    arm.position.set(ax, 0.48, 0)
    sofaGroup.add(arm)
  }
  // Cream throw blanket on left armrest & two cozy pillows
  const blanket = new Mesh(track(new BoxGeometry(0.32, 0.46, 0.88)), creamFabricMat)
  blanket.position.set(-1.08, 0.52, 0.02)
  blanket.rotation.z = 0.08
  sofaGroup.add(blanket)

  const creamPillow = new Mesh(track(new BoxGeometry(0.38, 0.34, 0.14)), creamFabricMat)
  creamPillow.position.set(-0.78, 0.65, -0.06)
  creamPillow.rotation.set(-0.22, 0.28, 0.18)
  sofaGroup.add(creamPillow)

  const plaidPillow = new Mesh(track(new BoxGeometry(0.38, 0.34, 0.14)), plaidMat)
  plaidPillow.position.set(0.78, 0.65, -0.06)
  plaidPillow.rotation.set(-0.2, -0.3, -0.16)
  sofaGroup.add(plaidPillow)
  scene.add(sofaGroup)

  // Two stacked hardcover books on the edge of the rug (just like room.webp!)
  const rugBook1 = new Mesh(track(new BoxGeometry(0.34, 0.045, 0.24)), powderBlueMat)
  rugBook1.position.set(0.98, 0.035, -1.62)
  rugBook1.rotation.y = 0.28
  scene.add(rugBook1)
  const rugBook2 = new Mesh(track(new BoxGeometry(0.31, 0.04, 0.22)), creamFabricMat)
  rugBook2.position.set(0.98, 0.078, -1.62)
  rugBook2.rotation.y = 0.14
  scene.add(rugBook2)

  // 3 Wooden Gallery Frame Backings + Overhead Brass Lamps on North Wall (aligned with CSS3D frames!)
  exportFrameBackings()
  function exportFrameBackings() {
    const frameSpecs = [
      { x: -1.36, y: 1.84, w: 1.16, h: 0.82 },
      { x: 0, y: 1.9, w: 1.24, h: 0.88 },
      { x: 1.36, y: 1.84, w: 1.16, h: 0.82 },
    ]
    for (const f of frameSpecs) {
      const woodBacking = new Mesh(track(new BoxGeometry(f.w + 0.09, f.h + 0.09, 0.045)), oakMat)
      woodBacking.position.set(f.x, f.y, -halfD + 0.025)
      scene.add(woodBacking)

      const matBoard = new Mesh(track(new BoxGeometry(f.w + 0.01, f.h + 0.01, 0.05)), creamWoodMat)
      matBoard.position.set(f.x, f.y, -halfD + 0.028)
      scene.add(matBoard)

      // Brass gallery picture lamp above each frame
      const arm = new Mesh(track(new BoxGeometry(0.03, 0.03, 0.16)), brassMat)
      arm.position.set(f.x, f.y + f.h / 2 + 0.13, -halfD + 0.08)
      scene.add(arm)
      const hood = new Mesh(track(new CylinderGeometry(0.026, 0.032, 0.34, 12)), brassMat)
      hood.rotation.z = Math.PI / 2
      hood.position.set(f.x, f.y + f.h / 2 + 0.12, -halfD + 0.16)
      scene.add(hood)
    }
  }

  // Floating wooden shelf above right side of North wall + trailing pothos + mini astronaut
  const northShelf = new Mesh(track(new BoxGeometry(1.42, 0.055, 0.24)), oakMat)
  northShelf.position.set(1.68, 2.78, -halfD + 0.13)
  scene.add(northShelf)

  const bookColors = ['#5b82b5', '#d98c5f', '#72a285', '#e4be74', '#8577b0', '#c96f6b']
  for (let i = 0; i < 6; i++) {
    const bMat = track(new MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.8 }))
    const bh = 0.19 + (i % 3) * 0.03
    const book = new Mesh(track(new BoxGeometry(0.042, bh, 0.17)), bMat)
    book.position.set(1.18 + i * 0.052, 2.81 + bh / 2, -halfD + 0.13)
    if (i === 5) book.rotation.z = -0.22
    scene.add(book)
  }

  // Tiny cute Astronaut figurine sitting on shelf edge
  const astroGroup = new Group()
  astroGroup.position.set(1.74, 2.84, -halfD + 0.19)
  const astroBody = new Mesh(track(new SphereGeometry(0.055, 14, 14)), creamWoodMat)
  astroBody.position.y = 0.04
  const astroHead = new Mesh(track(new SphereGeometry(0.062, 16, 16)), creamWoodMat)
  astroHead.position.y = 0.13
  const astroVisor = new Mesh(track(new SphereGeometry(0.045, 14, 14)), slateIronMat)
  astroVisor.position.set(0, 0.13, 0.03)
  astroGroup.add(astroBody, astroHead, astroVisor)
  scene.add(astroGroup)

  // Trailing pothos plant on right end of North shelf (cascading down sunlit wall clear of frames)
  addPottedVines(2.16, 2.81, -halfD + 0.14, 5)

  function addPottedVines(px: number, py: number, pz: number, vineCount: number) {
    const pot = new Mesh(track(new CylinderGeometry(0.09, 0.068, 0.15, 14)), creamWoodMat)
    pot.position.set(px, py + 0.075, pz)
    scene.add(pot)

    for (let v = 0; v < vineCount; v++) {
      const spread = (v - (vineCount - 1) / 2) * 0.055
      const lengthSteps = 4 + (v % 3) * 2
      for (let s = 0; s < lengthSteps; s++) {
        const leaf = new Mesh(
          track(new SphereGeometry(0.045, 8, 8)),
          (v + s) % 2 === 0 ? leafMat : leafDarkMat,
        )
        leaf.scale.set(1.25, 0.35, 0.85)
        leaf.position.set(
          px + spread + Math.sin(s * 1.3 + v) * 0.025,
          py + 0.12 - s * 0.085,
          pz + 0.06 + (s > 1 ? 0.04 : 0),
        )
        leaf.rotation.set(0.35, v * 0.5, s * 0.25)
        scene.add(leaf)
      }
    }
  }

  // ── 3. East Zone (Yaw +90°): Sunlit Window Study Desk, Laptop, Cube Lamp, Vintage Radio & Blue Cabinet ──
  const deskGroup = new Group()
  deskGroup.position.set(3.16, 0, 0.18)

  const deskTop = new Mesh(track(new BoxGeometry(0.88, 0.055, 2.08)), oakMat)
  deskTop.position.set(0, 0.76, 0)
  deskGroup.add(deskTop)

  for (const [lx, lz] of [
    [-0.36, -0.94],
    [0.36, -0.94],
    [-0.36, 0.94],
    [0.36, 0.94],
  ]) {
    const leg = new Mesh(track(new CylinderGeometry(0.032, 0.022, 0.74, 10)), warmWoodMat)
    leg.position.set(lx, 0.37, lz)
    deskGroup.add(leg)
  }

  // Desk mat
  const deskMatMesh = new Mesh(
    track(new BoxGeometry(0.56, 0.008, 1.18)),
    track(new MeshStandardMaterial({ color: '#566985', roughness: 0.92 })),
  )
  deskMatMesh.position.set(-0.06, 0.792, -0.02)
  deskGroup.add(deskMatMesh)

  // Sleek open laptop toward left side of desk
  const laptopBase = new Mesh(track(new BoxGeometry(0.28, 0.014, 0.38)), creamWoodMat)
  laptopBase.position.set(0.06, 0.802, -0.52)
  laptopBase.rotation.y = -0.24
  deskGroup.add(laptopBase)

  const laptopScreenMat = track(
    new MeshStandardMaterial({
      color: '#e8f1ff',
      emissive: '#78a5e3',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  )
  const laptopLid = new Mesh(track(new BoxGeometry(0.014, 0.24, 0.38)), laptopScreenMat)
  laptopLid.position.set(0.18, 0.915, -0.55)
  laptopLid.rotation.y = -0.24
  laptopLid.rotation.z = -0.22
  deskGroup.add(laptopLid)

  // Angled wooden stand on desk where CSS3D Resume Portfolio sits
  const resumeEasel = new Mesh(track(new BoxGeometry(0.42, 0.03, 0.56)), warmWoodMat)
  resumeEasel.position.set(-0.04, 0.815, 0.16)
  resumeEasel.rotation.z = 0.16
  deskGroup.add(resumeEasel)

  // Ceramic coffee mug on desk
  const mug = new Mesh(track(new CylinderGeometry(0.045, 0.04, 0.095, 14)), creamWoodMat)
  mug.position.set(-0.18, 0.835, -0.32)
  deskGroup.add(mug)

  scene.add(deskGroup)

  // Desk chair tucked slightly to +Z side so view of Resume on desk stays unobstructed
  const chairGroup = new Group()
  chairGroup.position.set(2.42, 0, 0.78)
  chairGroup.rotation.y = 0.55
  const chairSeat = new Mesh(track(new CylinderGeometry(0.25, 0.24, 0.06, 18)), sofaBlueMat)
  chairSeat.position.y = 0.46
  const chairBack = new Mesh(track(new BoxGeometry(0.06, 0.34, 0.42)), sofaBlueMat)
  chairBack.position.set(-0.21, 0.68, 0)
  chairBack.rotation.z = 0.15
  const chairStem = new Mesh(track(new CylinderGeometry(0.03, 0.03, 0.44, 10)), warmWoodMat)
  chairStem.position.y = 0.22
  const chairBase = new Mesh(track(new CylinderGeometry(0.24, 0.26, 0.03, 16)), warmWoodMat)
  chairBase.position.y = 0.02
  chairGroup.add(chairSeat, chairBack, chairStem, chairBase)
  scene.add(chairGroup)

  // Clickable Warm Cube Lamp on right end of desk (echoing room.webp!)
  const cubeLampGroup = new Group()
  cubeLampGroup.position.set(3.32, 0.79, 0.88)
  const lampBase = new Mesh(track(new BoxGeometry(0.22, 0.04, 0.22)), warmWoodMat)
  lampBase.position.y = 0.02
  const lampShadeMat = track(
    new MeshStandardMaterial({
      color: '#fff2cf',
      emissive: '#ffbe5c',
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }),
  )
  const lampCube = new Mesh(track(new BoxGeometry(0.21, 0.22, 0.21)), lampShadeMat)
  lampCube.position.y = 0.15
  cubeLampGroup.add(lampBase, lampCube)
  tagInteractive(cubeLampGroup, 'lamp', '切换房间早/午/夜光影', interactiveMeshes)
  scene.add(cubeLampGroup)

  // Clickable Vintage Wooden Radio beside lamp
  const radioGroup = new Group()
  radioGroup.position.set(3.34, 0.79, -0.84)
  radioGroup.rotation.y = -0.22
  const radioBody = new Mesh(track(new BoxGeometry(0.16, 0.17, 0.28)), warmWoodMat)
  radioBody.position.y = 0.085
  const radioGrilleMat = track(
    new MeshStandardMaterial({
      color: '#e8dcc4',
      emissive: '#ffbe6b',
      emissiveIntensity: 0.05,
      roughness: 0.82,
    }),
  )
  const radioGrille = new Mesh(track(new BoxGeometry(0.015, 0.12, 0.15)), radioGrilleMat)
  radioGrille.position.set(-0.08, 0.085, -0.04)
  const radioDial = new Mesh(track(new CylinderGeometry(0.026, 0.026, 0.02, 14)), brassMat)
  radioDial.rotation.z = Math.PI / 2
  radioDial.position.set(-0.085, 0.09, 0.08)
  radioGroup.add(radioBody, radioGrille, radioDial)
  tagInteractive(radioGroup, 'radio', '复古收音机 · 轻音乐开关', interactiveMeshes)
  scene.add(radioGroup)

  // Powder-blue vintage metal cabinet + sky skateboard at North-East corner (from room.webp!)
  const blueCabinet = new Mesh(track(new BoxGeometry(0.56, 0.86, 0.68)), powderBlueMat)
  blueCabinet.position.set(3.38, 0.45, -1.92)
  scene.add(blueCabinet)

  const skateDeck = new Mesh(
    track(new BoxGeometry(0.03, 0.78, 0.21)),
    track(new MeshStandardMaterial({ color: '#589ad6', roughness: 0.55 })),
  )
  skateDeck.position.set(3.42, 0.41, -1.42)
  skateDeck.rotation.z = 0.22
  scene.add(skateDeck)

  // Potted leafy plant on window sill
  addPottedVines(halfW - 0.11, winYMin + 0.01, -0.95, 4)

  // ── 4. South Zone (Yaw 180°): Experience Corkboard Gallery Wall + Mid-Century Credenza + Monstera ──
  const corkFrame = new Mesh(track(new BoxGeometry(4.06, 1.54, 0.05)), oakMat)
  corkFrame.position.set(0, 1.84, halfD - 0.026)
  scene.add(corkFrame)

  const corkBoard = new Mesh(
    track(new BoxGeometry(3.9, 1.38, 0.056)),
    track(new MeshStandardMaterial({ map: corkTex, roughness: 0.94 })),
  )
  corkBoard.position.set(0, 1.84, halfD - 0.028)
  scene.add(corkBoard)

  // Overhead brass spotlight rail above Experience Corkboard
  const expRail = new Mesh(track(new CylinderGeometry(0.016, 0.016, 3.4, 12)), brassMat)
  expRail.rotation.z = Math.PI / 2
  expRail.position.set(0, 2.76, halfD - 0.16)
  scene.add(expRail)
  for (const sx of [-1.26, 0, 1.26]) {
    const spot = new Mesh(track(new ConeGeometry(0.055, 0.13, 12)), brassMat)
    spot.position.set(sx, 2.7, halfD - 0.16)
    spot.rotation.x = -0.35
    scene.add(spot)
  }

  // Credenza sideboard under Experience Wall
  const credenza = new Group()
  credenza.position.set(0, 0, 3.34)
  const credBody = new Mesh(track(new BoxGeometry(2.45, 0.54, 0.52)), oakMat)
  credBody.position.y = 0.42
  credenza.add(credBody)
  for (const cx of [-1.05, 1.05]) {
    for (const cz of [-0.2, 0.2]) {
      const leg = new Mesh(track(new CylinderGeometry(0.026, 0.018, 0.16, 10)), warmWoodMat)
      leg.position.set(cx, 0.08, cz)
      credenza.add(leg)
    }
  }
  // Retro camera & stacked exhibition albums on credenza
  const camBody = new Mesh(track(new BoxGeometry(0.16, 0.1, 0.08)), slateIronMat)
  camBody.position.set(-0.62, 0.74, 0.02)
  camBody.rotation.y = 0.3
  const camLens = new Mesh(track(new CylinderGeometry(0.036, 0.036, 0.06, 14)), brassMat)
  camLens.rotation.x = Math.PI / 2
  camLens.position.set(-0.6, 0.74, -0.03)
  credenza.add(camBody, camLens)
  scene.add(credenza)

  // Lush Potted Monstera beside Credenza
  const monsteraPot = new Mesh(track(new CylinderGeometry(0.2, 0.15, 0.36, 16)), creamWoodMat)
  monsteraPot.position.set(-1.72, 0.18, 3.24)
  scene.add(monsteraPot)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2
    const stemH = 0.42 + (i % 3) * 0.14
    const leaf = new Mesh(track(new SphereGeometry(0.16, 10, 10)), i % 2 === 0 ? leafMat : leafDarkMat)
    leaf.scale.set(1.2, 0.16, 0.85)
    leaf.position.set(-1.72 + Math.cos(ang) * 0.22, 0.36 + stemH * 0.65, 3.24 + Math.sin(ang) * 0.22)
    leaf.rotation.set(Math.sin(ang) * 0.4, ang, Math.cos(ang) * 0.4)
    scene.add(leaf)
  }

  // ── 5. West Zone (Yaw -90°): Tall Bookshelf, Spinning Globe, Guitar & Amp, Notes Board, Cat Lamp & Companion ──
  const shelfGroup = new Group()
  shelfGroup.position.set(-3.42, 0, -1.58)

  // Vertical iron uprights
  for (const ux of [-0.22, 0.22]) {
    for (const uz of [-0.58, 0.58]) {
      const post = new Mesh(track(new BoxGeometry(0.035, 2.38, 0.035)), slateIronMat)
      post.position.set(ux, 1.19, uz)
      shelfGroup.add(post)
    }
  }
  // 5 Wooden Shelf Planks + Colorful Books & Storage Boxes
  for (let s = 0; s < 5; s++) {
    const sy = 0.26 + s * 0.48
    const plank = new Mesh(track(new BoxGeometry(0.46, 0.035, 1.22)), oakMat)
    plank.position.set(0, sy, 0)
    shelfGroup.add(plank)

    if (s !== 2) {
      for (let b = 0; b < 6; b++) {
        const bMat = track(
          new MeshStandardMaterial({ color: bookColors[(s * 3 + b) % bookColors.length], roughness: 0.82 }),
        )
        const bh = 0.22 + ((s + b) % 3) * 0.04
        const book = new Mesh(track(new BoxGeometry(0.22, bh, 0.044)), bMat)
        book.position.set(0.02, sy + 0.02 + bh / 2, -0.44 + b * 0.058)
        shelfGroup.add(book)
      }
      const box = new Mesh(track(new BoxGeometry(0.28, 0.18, 0.32)), creamWoodMat)
      box.position.set(0.02, sy + 0.11, 0.28)
      shelfGroup.add(box)
    }
  }
  scene.add(shelfGroup)
  addPottedVines(-3.36, 2.2, -2.02, 5)

  // Clickable Illuminated World Globe on Shelf Tier 2 (from room.webp!)
  const globeStandGroup = new Group()
  globeStandGroup.position.set(-3.38, 1.24, -1.35)
  const globeBase = new Mesh(track(new CylinderGeometry(0.08, 0.1, 0.03, 16)), brassMat)
  globeBase.position.y = 0.015
  const globeArc = new Mesh(track(new TorusGeometry(0.155, 0.012, 10, 24, Math.PI)), brassMat)
  globeArc.rotation.z = -Math.PI / 2
  globeArc.position.y = 0.19
  const globeSphereMat = track(
    new MeshStandardMaterial({
      map: globeTex,
      emissive: '#ffd98e',
      emissiveIntensity: 0.18,
      roughness: 0.55,
    }),
  )
  const globeSphere = new Mesh(track(new SphereGeometry(0.135, 24, 18)), globeSphereMat)
  globeSphere.position.y = 0.19
  globeSphere.rotation.z = 0.38
  globeStandGroup.add(globeBase, globeArc, globeSphere)
  tagInteractive(globeStandGroup, 'globe', '转动发光地球仪', interactiveMeshes)
  scene.add(globeStandGroup)

  // Clickable Sunburst Electric Guitar & Vintage Amp beside Bookshelf (from room.webp!)
  const ampBox = new Mesh(track(new BoxGeometry(0.36, 0.44, 0.48)), slateIronMat)
  ampBox.position.set(-3.36, 0.22, -2.55)
  scene.add(ampBox)
  const ampGrille = new Mesh(
    track(new PlaneGeometry(0.38, 0.3)),
    track(new MeshStandardMaterial({ color: '#8f877b', roughness: 0.9 })),
  )
  ampGrille.rotation.y = Math.PI / 2
  ampGrille.position.set(-3.175, 0.2, -2.55)
  scene.add(ampGrille)

  const guitarGroup = new Group()
  guitarGroup.position.set(-3.32, 0.02, -3.08)
  guitarGroup.rotation.set(0.08, 0.42, -0.18)
  const guitarBody = new Mesh(
    track(new CylinderGeometry(0.19, 0.22, 0.06, 20)),
    track(new MeshStandardMaterial({ color: '#c87333', roughness: 0.38, metalness: 0.12 })),
  )
  guitarBody.rotation.z = Math.PI / 2
  guitarBody.position.y = 0.32
  const guitarPickguard = new Mesh(track(new CylinderGeometry(0.12, 0.14, 0.066, 16)), creamWoodMat)
  guitarPickguard.rotation.z = Math.PI / 2
  guitarPickguard.position.set(0.005, 0.34, 0.02)
  const guitarNeck = new Mesh(track(new BoxGeometry(0.035, 0.68, 0.055)), warmWoodMat)
  guitarNeck.position.y = 0.78
  guitarGroup.add(guitarBody, guitarPickguard, guitarNeck)
  tagInteractive(guitarGroup, 'guitar', '轻拨木电吉他和弦', interactiveMeshes)
  scene.add(guitarGroup)

  // Notes Wall Wooden Backing Frame on West Wall (aligned with CSS3D Notes Board at z = +0.52)
  const notesBacking = new Mesh(track(new BoxGeometry(0.05, 1.34, 2.76)), oakMat)
  notesBacking.position.set(-halfW + 0.026, 1.82, 0.55)
  scene.add(notesBacking)
  const notesLinen = new Mesh(
    track(new BoxGeometry(0.056, 1.22, 2.62)),
    track(new MeshStandardMaterial({ color: '#f3ede1', roughness: 0.95 })),
  )
  notesLinen.position.set(-halfW + 0.028, 1.82, 0.55)
  scene.add(notesLinen)

  // Reading Nook Cushion + Glowing Cat Nightlight + Curly-Haired Boy Companion (West-South cozy corner!)
  const cushion = new Mesh(track(new CylinderGeometry(0.56, 0.6, 0.14, 24)), creamFabricMat)
  cushion.position.set(-2.65, 0.07, 2.25)
  scene.add(cushion)

  // Cute Glowing Cat Nightlight (from room.webp!)
  const catLampGroup = new Group()
  catLampGroup.position.set(-3.12, 0, 1.52)
  const catMat = track(
    new MeshStandardMaterial({
      color: '#ffefc2',
      emissive: '#ffc459',
      emissiveIntensity: 0.92,
      roughness: 0.42,
    }),
  )
  const catBody = new Mesh(track(new SphereGeometry(0.14, 18, 16)), catMat)
  catBody.scale.set(1.08, 0.88, 1.02)
  catBody.position.y = 0.12
  const earL = new Mesh(track(new ConeGeometry(0.045, 0.085, 10)), catMat)
  earL.position.set(-0.06, 0.24, -0.05)
  earL.rotation.x = -0.2
  const earR = new Mesh(track(new ConeGeometry(0.045, 0.085, 10)), catMat)
  earR.position.set(-0.06, 0.24, 0.05)
  earR.rotation.x = 0.2
  catLampGroup.add(catBody, earL, earR)
  tagInteractive(catLampGroup, 'cat-lamp', '猫咪小夜灯 · 切换光影氛围', interactiveMeshes)
  scene.add(catLampGroup)

  // Curly-Haired Boy Companion Billboard sitting cozily on the reading cushion!
  const companionGroup = new Group()
  companionGroup.position.set(-2.62, 0.56, 2.24)
  companionGroup.lookAt(0, 0.68, 0)

  const charCanvas = document.createElement('canvas')
  charCanvas.width = 384
  charCanvas.height = 480
  const charCtx = charCanvas.getContext('2d')!
  const charTex = track(new Texture(charCanvas))
  charTex.colorSpace = SRGBColorSpace
  charTex.anisotropy = maxAnisotropy

  const companionMat = track(
    new MeshBasicMaterial({
      map: charTex,
      transparent: true,
      alphaTest: 0.06,
      side: DoubleSide,
      color: '#ffffff',
    }),
  )
  const companionMesh = new Mesh(track(new PlaneGeometry(0.84, 1.05)), companionMat)
  companionGroup.add(companionMesh)
  tagInteractive(companionGroup, 'companion', '和小男孩对话互动 💬', interactiveMeshes)
  scene.add(companionGroup)

  // Load sleeping poster + awake/blink sprite sheets for expressive conversation states
  const charSprites: {
    poster: HTMLImageElement | null
    observe6: HTMLImageElement | null
    observe8: HTMLImageElement | null
  } = { poster: null, observe6: null, observe8: null }

  let companionMood: CompanionMood = 'sleeping'
  let activePoseKey = ''

  function drawCharacterPose(pose: 'sleep' | 'neutral' | 'think' | 'blink' | 'talk') {
    if (pose === activePoseKey) return
    const { poster, observe6, observe8 } = charSprites
    charCtx.clearRect(0, 0, 384, 480)
    if (pose === 'sleep' || !observe6) {
      if (poster) charCtx.drawImage(poster, 0, 0, 384, 480)
      else return
    } else if (pose === 'blink' && observe8) {
      charCtx.drawImage(observe8, 0, 480, 384, 480, 0, 0, 384, 480)
    } else if (pose === 'talk' && observe8) {
      charCtx.drawImage(observe8, 1152, 1440, 384, 480, 0, 0, 384, 480)
    } else if (pose === 'think') {
      charCtx.drawImage(observe6, 768, 960, 384, 480, 0, 0, 384, 480)
    } else {
      charCtx.drawImage(observe6, 384, 0, 384, 480, 0, 0, 384, 480)
    }
    activePoseKey = pose
    charTex.needsUpdate = true
  }

  function loadImg(relPath: string, onDone: (img: HTMLImageElement) => void) {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => onDone(img)
    img.src = `${import.meta.env.BASE_URL}character/${relPath}`
  }
  loadImg('poster.png', (img) => {
    charSprites.poster = img
    activePoseKey = ''
    drawCharacterPose(companionMood === 'sleeping' ? 'sleep' : 'neutral')
  })
  loadImg('observe-6.webp', (img) => {
    charSprites.observe6 = img
    if (companionMood !== 'sleeping') {
      activePoseKey = ''
      drawCharacterPose('neutral')
    }
  })
  loadImg('observe-8.webp', (img) => {
    charSprites.observe8 = img
  })

  // ── 6. Floating Sunlit Dust Motes (soft circular bokeh kept clear of near-plane) ──
  const dustCount = 72
  const dustPositions = new Float32Array(dustCount * 3)
  const dustPhases = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i++) {
    const angle = (i / dustCount) * Math.PI * 2 + (i % 7) * 0.31
    const radius = 1.65 + ((i * 37) % 100) / 100 * 1.75
    dustPositions[i * 3] = Math.cos(angle) * radius
    dustPositions[i * 3 + 1] = 0.55 + ((i * 53) % 100) / 100 * 2.25
    dustPositions[i * 3 + 2] = Math.sin(angle) * radius
    dustPhases[i] = (i * 1.37) % (Math.PI * 2)
  }
  const dustDotTex = track(createSoftGlowDotTexture())
  const dustGeo = track(new BufferGeometry())
  dustGeo.setAttribute('position', new BufferAttribute(dustPositions, 3))
  const dustMat = track(
    new PointsMaterial({
      map: dustDotTex,
      color: '#ffe2a6',
      size: 0.052,
      transparent: true,
      opacity: 0.52,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustPoints = new Points(dustGeo, dustMat)
  scene.add(dustPoints)

  // ── 7. Three-Period Dynamic Lighting Rig (Morning / Afternoon / Night) ──
  const ambientLight = new AmbientLight('#ebd9c8', 1.38)
  const hemiLight = new HemisphereLight('#fff8eb', '#9eb6dc', 0.68)
  const sunLight = new DirectionalLight('#ffca7a', 2.35)
  sunLight.position.set(5.2, 2.9, 0.6)

  // Indoor warm point lights (desk cube lamp, gallery wall wash, experience rail, cat nightlight)
  const deskLampLight = new PointLight('#ffb757', 0.45, 4.6, 1.6)
  deskLampLight.position.set(3.15, 1.18, 0.85)

  const galleryLight = new PointLight('#ffd394', 0.42, 5.2, 1.5)
  galleryLight.position.set(0, 2.48, -2.85)

  const expWallLight = new PointLight('#ffd394', 0.38, 5.2, 1.5)
  expWallLight.position.set(0, 2.52, 2.85)

  const catLight = new PointLight('#ffc266', 0.35, 3.4, 1.7)
  catLight.position.set(-2.95, 0.42, 1.55)

  scene.add(ambientLight, hemiLight, sunLight, deskLampLight, galleryLight, expWallLight, catLight)

  // Smooth interpolation targets for time-of-day transitions
  let targetTheme = lightingThemes.afternoon
  const currentWallColor = new Color(targetTheme.wallTint)
  const currentFloorColor = new Color(targetTheme.floorTint)
  const currentCeilColor = new Color(targetTheme.ceilingTint)
  const currentAmbColor = new Color(targetTheme.ambientColor)
  const currentSunColor = new Color(targetTheme.sunColor)
  const currentFillColor = new Color(targetTheme.fillColor)
  const currentStripeColor = new Color(targetTheme.blindStripeColor)
  const targetColorTmp = new Color()

  function applyThemeImmediate(period: TimePeriod) {
    const theme = lightingThemes[period]
    targetTheme = theme
    skyPlaneMat.map = skyTextures[period]
    skyPlaneMat.needsUpdate = true

    currentWallColor.set(theme.wallTint)
    currentFloorColor.set(theme.floorTint)
    currentCeilColor.set(theme.ceilingTint)
    currentAmbColor.set(theme.ambientColor)
    currentSunColor.set(theme.sunColor)
    currentFillColor.set(theme.fillColor)
    currentStripeColor.set(theme.blindStripeColor)

    wallMat.color.copy(currentWallColor)
    floorMat.color.copy(currentFloorColor)
    ceilingMat.color.copy(currentCeilColor)
    ambientLight.color.copy(currentAmbColor)
    ambientLight.intensity = theme.ambientIntensity
    sunLight.color.copy(currentSunColor)
    sunLight.intensity = theme.sunIntensity
    sunLight.position.set(...theme.sunPosition)
    hemiLight.groundColor.copy(currentFillColor)
    hemiLight.intensity = theme.fillIntensity

    deskLampLight.intensity = theme.lampIntensity
    galleryLight.intensity = theme.lampIntensity * 0.72 + 0.25
    expWallLight.intensity = theme.lampIntensity * 0.68 + 0.22
    catLight.intensity = theme.lampIntensity * 0.62 + 0.18

    lampShadeMat.emissiveIntensity = 0.35 + theme.lampGlowOpacity * 1.15
    catMat.emissiveIntensity = 0.42 + theme.lampGlowOpacity * 1.05
    globeSphereMat.emissiveIntensity = 0.12 + theme.lampGlowOpacity * 0.45
    companionMat.color.set(period === 'night' ? '#d8c8ba' : '#ffffff')

    wallSunPatchMat.color.copy(currentStripeColor)
    floorSunPatchMat.color.copy(currentStripeColor)
    wallSunPatchMat.opacity = theme.blindStripeOpacity
    floorSunPatchMat.opacity = theme.blindStripeOpacity * 0.82
    dustMat.color.set(theme.dustColor)
    dustMat.opacity = theme.dustOpacity
  }

  let transitionProgress = 1
  function setTimePeriod(period: TimePeriod) {
    targetTheme = lightingThemes[period]
    skyPlaneMat.map = skyTextures[period]
    skyPlaneMat.needsUpdate = true
    companionMat.color.set(period === 'night' ? '#dfd0c2' : '#ffffff')
    transitionProgress = 0
  }

  // Interactive prop micro-animations
  let globeSpinVel = 0
  let guitarVib = 0
  let companionBounce = 0
  let radioPlaying = false

  applyThemeImmediate('afternoon')

  return {
    scene,
    interactiveMeshes,
    setTimePeriod,
    setCompanionMood(mood: CompanionMood) {
      companionMood = mood
      if (mood === 'sleeping') drawCharacterPose('sleep')
      else if (mood === 'thinking') drawCharacterPose('think')
      else drawCharacterPose('neutral')
      companionBounce = mood === 'waking' || mood === 'happy' ? 1 : 0.45
    },
    spinGlobe() {
      globeSpinVel = 7.5
    },
    pluckGuitar() {
      guitarVib = 1
    },
    pulseRadio(playing: boolean) {
      radioPlaying = playing
      radioGrilleMat.emissiveIntensity = playing ? 0.55 : 0.05
    },
    nudgeCompanion() {
      companionBounce = 1
    },
    tick(dt: number, elapsed: number) {
      let active = false

      // Smoothly blend lighting when period changes
      if (transitionProgress < 1) {
        active = true
        const step = Math.min(1, dt * 3.2)
        transitionProgress = Math.min(1, transitionProgress + dt * 0.9)

        wallMat.color.lerp(targetColorTmp.set(targetTheme.wallTint), step)
        floorMat.color.lerp(targetColorTmp.set(targetTheme.floorTint), step)
        ceilingMat.color.lerp(targetColorTmp.set(targetTheme.ceilingTint), step)
        ambientLight.color.lerp(targetColorTmp.set(targetTheme.ambientColor), step)
        ambientLight.intensity += (targetTheme.ambientIntensity - ambientLight.intensity) * step
        sunLight.color.lerp(targetColorTmp.set(targetTheme.sunColor), step)
        sunLight.intensity += (targetTheme.sunIntensity - sunLight.intensity) * step
        hemiLight.groundColor.lerp(targetColorTmp.set(targetTheme.fillColor), step)
        hemiLight.intensity += (targetTheme.fillIntensity - hemiLight.intensity) * step

        deskLampLight.intensity += (targetTheme.lampIntensity - deskLampLight.intensity) * step
        galleryLight.intensity += (targetTheme.lampIntensity * 0.72 + 0.25 - galleryLight.intensity) * step
        expWallLight.intensity += (targetTheme.lampIntensity * 0.68 + 0.22 - expWallLight.intensity) * step
        catLight.intensity += (targetTheme.lampIntensity * 0.62 + 0.18 - catLight.intensity) * step

        const targetEmissive = 0.35 + targetTheme.lampGlowOpacity * 1.15
        lampShadeMat.emissiveIntensity += (targetEmissive - lampShadeMat.emissiveIntensity) * step
        catMat.emissiveIntensity += (0.42 + targetTheme.lampGlowOpacity * 1.05 - catMat.emissiveIntensity) * step

        wallSunPatchMat.color.lerp(targetColorTmp.set(targetTheme.blindStripeColor), step)
        floorSunPatchMat.color.copy(wallSunPatchMat.color)
        wallSunPatchMat.opacity += (targetTheme.blindStripeOpacity - wallSunPatchMat.opacity) * step
        floorSunPatchMat.opacity = wallSunPatchMat.opacity * 0.82
        dustMat.opacity += (targetTheme.dustOpacity - dustMat.opacity) * step
      }

      if (globeSpinVel > 0.02) {
        active = true
        globeSphere.rotation.y += globeSpinVel * dt
        globeSpinVel *= Math.exp(-2.1 * dt)
      }

      if (guitarVib > 0.01) {
        active = true
        guitarGroup.rotation.z = -0.18 + Math.sin(elapsed * 42) * 0.035 * guitarVib
        guitarVib = Math.max(0, guitarVib - dt * 1.25)
      } else {
        guitarGroup.rotation.z = -0.18
      }

      if (companionBounce > 0.01) {
        active = true
        const lift = Math.sin(companionBounce * Math.PI) * 0.055
        companionMesh.position.y = lift
        companionBounce = Math.max(0, companionBounce - dt * 2.2)
      } else if (companionMood === 'talking') {
        active = true
        companionMesh.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.022
      } else {
        companionMesh.position.y = 0
      }

      // Expressive blinking & talking pose animation when awake
      if (companionMood === 'sleeping') {
        drawCharacterPose('sleep')
      } else if (companionMood === 'thinking') {
        active = true
        drawCharacterPose('think')
      } else if (companionMood === 'talking') {
        const talkBeat = Math.floor(elapsed * 5.2) % 2 === 0
        drawCharacterPose(talkBeat ? 'talk' : 'neutral')
      } else {
        const blinkCycle = elapsed % 3.6
        if (blinkCycle > 3.44) {
          active = true
          drawCharacterPose('blink')
        } else {
          drawCharacterPose('neutral')
        }
      }

      if (radioPlaying) {
        active = true
        const s = 1 + Math.sin(elapsed * 9) * 0.025
        radioBody.scale.set(1, s, s)
      } else {
        radioBody.scale.set(1, 1, 1)
      }

      // Gentle dust drift when scene is rendering
      const posAttr = dustGeo.getAttribute('position') as BufferAttribute
      for (let i = 0; i < dustCount; i++) {
        const phase = dustPhases[i]
        const baseY = posAttr.getY(i)
        let nextY = baseY + (0.018 + Math.sin(elapsed * 0.7 + phase) * 0.008) * dt
        if (nextY > 3.0) nextY = 0.4
        posAttr.setY(i, nextY)
      }
      posAttr.needsUpdate = true

      return active
    },
    dispose() {
      for (const item of disposables) item.dispose()
    },
  }
}
