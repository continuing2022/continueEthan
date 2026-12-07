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
} from 'three'
import { contactShadows, configureShadow, shadowFurniture } from './roomShadows'
import { createCupSteam } from './roomMotion'
import { createFurniture } from './createFurniture'
import { createDeskSetup, type DeskSurfaceAnchor } from './createDeskSetup'
import { mountLifeProps } from './life/mountLife'
import type { LifePropId } from './life/params'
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

export type InteractivePropId = 'lamp' | 'cat-lamp' | 'radio' | 'globe' | 'guitar' | 'companion' | LifePropId

export interface PropHit {
  id: InteractivePropId
  label: string
}

export interface BuiltRoomScene {
  scene: Scene
  interactiveMeshes: Mesh[]
  monitorScreenAnchor: DeskSurfaceAnchor
  resumeEaselAnchor: DeskSurfaceAnchor
  setTimePeriod: (period: TimePeriod) => void
  setCompanionMood: (mood: CompanionMood) => void
  spinGlobe: () => void
  pluckGuitar: () => void
  pulseRadio: (playing: boolean) => void
  nudgeCompanion: () => void
  setLifeHover: (id: InteractivePropId | null) => void
  toggleDoor: () => boolean
  shootBasketball: () => boolean
  rollSkate: () => boolean
  consumingMotion: () => boolean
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

export function buildRoomScene(maxAnisotropy: number, shadowSize: 512 | 1024, reducedMotion: boolean, initialPeriod: TimePeriod, wake: () => void): BuiltRoomScene {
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
    piece.receiveShadow = true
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
  const slats: Mesh[] = []
  const blindSlats = 12
  for (let i = 0; i < blindSlats; i++) {
    const slat = new Mesh(track(new BoxGeometry(0.035, 0.012, winW - 0.04)), creamWoodMat)
    slat.position.set(halfW - 0.04, winYMax - 0.08 - i * 0.052, winZCenter)
    slat.rotation.z = 0.35
    slats.push(slat)
    windowGroup.add(slat)
  }
  scene.add(windowGroup)

  // Woven pile above a low bound edge, with the fringe extending onto the floor.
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
  const rugBinding = new Mesh(
    track(new CylinderGeometry(1.735, 1.742, 0.026, 96)),
    track(new MeshStandardMaterial({ color: '#bbac92', roughness: 0.97 })),
  )
  rugBinding.position.set(-0.15, 0.014, -0.85)
  scene.add(rugBinding)
  rug.position.set(-0.15, 0.028, -0.85)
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

  for (const surface of [floor, ceiling, northWall, southWall, westWall, rug, rugBinding, sill]) surface.receiveShadow = true
  const contacts = contactShadows(track)
  const furniture = createFurniture(track, maxAnisotropy, globeTex, plaidTex, contacts.place)
  shadowFurniture(furniture.root)
  scene.add(furniture.root)
  const { floorLamp, globeSphere, globeSphereMat, guitar: guitarGroup, catMat } = furniture
  tagInteractive(floorLamp.lamp, 'lamp', '落地灯 · 切换房间早/午/夜光影', interactiveMeshes)
  tagInteractive(furniture.globe, 'globe', '转动发光地球仪', interactiveMeshes)
  tagInteractive(guitarGroup, 'guitar', '轻拨木电吉他和弦', interactiveMeshes)
  tagInteractive(furniture.cat, 'cat-lamp', '猫咪小夜灯 · 切换光影氛围', interactiveMeshes)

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

  // East window study
  const desk = createDeskSetup(track, maxAnisotropy, contacts.place)
  shadowFurniture(desk.root)
  const updateSteam = reducedMotion ? undefined : createCupSteam(desk.cup, track)
  const { radio, radioGrilleMat, lampShadeMat, deskLampLight } = desk
  scene.add(desk.root)
  const life = mountLifeProps({
    track,
    placeContact: contacts.place,
    anisotropy: maxAnisotropy,
    reducedMotion,
  })
  scene.add(life.root)
  for (const item of life.interactives) tagInteractive(item.object, item.id, item.label, interactiveMeshes)
  scene.add(contacts.build())
  tagInteractive(radio, 'radio', '复古收音机 · 轻音乐开关', interactiveMeshes)
  tagInteractive(desk.lamp, 'lamp', '切换房间早/午/夜光影', interactiveMeshes)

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

  let disposed = false
  function loadImg(relPath: string, onDone: (img: HTMLImageElement) => void) {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (disposed) return
      onDone(img)
      wake()
    }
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
  const sunLight = track(new DirectionalLight('#ffca7a', 2.35))
  configureShadow(sunLight, shadowSize, -0.00018, 0.013, 2.3)
  sunLight.shadow.intensity = 0.78
  Object.assign(sunLight.shadow.camera, { left: -5, right: 5, top: 4.3, bottom: -4.3, near: 0.1, far: 14 })
  sunLight.shadow.camera.updateProjectionMatrix()
  configureShadow(deskLampLight, shadowSize, -0.00012, 0.0016, 1.8)
  deskLampLight.shadow.intensity = 0.83
  deskLampLight.shadow.camera.near = 0.025
  deskLampLight.shadow.camera.updateProjectionMatrix()
  if (shadowSize === 1024) {
    configureShadow(floorLamp.light, shadowSize, -0.00035, 0.009, 1.6)
    floorLamp.light.shadow.intensity = 0.62
    // Start outside the 0.27 m shade so its binding cannot project giant rings on the wall.
    floorLamp.light.shadow.camera.near = 0.34
    floorLamp.light.shadow.camera.far = floorLamp.light.distance
    floorLamp.light.shadow.camera.updateProjectionMatrix()
  }
  sunLight.position.set(5.2, 2.9, 0.6)

  const galleryLight = track(new PointLight('#ffd394', 0.42, 5.2, 1.5))
  galleryLight.position.set(0, 2.48, -2.85)

  const expWallLight = track(new PointLight('#ffd394', 0.38, 5.2, 1.5))
  expWallLight.position.set(0, 2.52, 2.85)

  const catLight = track(new PointLight('#ffbf79', 0.35, 3.4, 1.7))
  catLight.position.set(-2.95, 0.42, 1.55)

  scene.add(ambientLight, hemiLight, sunLight, galleryLight, expWallLight, catLight)

  let theme = lightingThemes[initialPeriod]
  let transitionRemaining = 0
  let lampPower = theme.lampIntensity
  let lampGlow = theme.lampGlowOpacity
  const tint = new Color()
  const blend = (from: number, to: number, fraction: number) => from + (to - from) * fraction

  function applyTheme(step: number) {
    wallMat.color.lerp(tint.set(theme.wallTint), step)
    floorMat.color.lerp(tint.set(theme.floorTint), step)
    ceilingMat.color.lerp(tint.set(theme.ceilingTint), step)
    ambientLight.color.lerp(tint.set(theme.ambientColor), step)
    sunLight.color.lerp(tint.set(theme.sunColor), step)
    hemiLight.groundColor.lerp(tint.set(theme.fillColor), step)
    hemiLight.color.lerp(tint.set(theme.id === 'night' ? '#b0c6f2' : '#fff8eb'), step)
    ambientLight.intensity = blend(ambientLight.intensity, theme.ambientIntensity, step)
    sunLight.intensity = blend(sunLight.intensity, theme.sunIntensity, step)
    hemiLight.intensity = blend(hemiLight.intensity, theme.fillIntensity, step)
    lampPower = blend(lampPower, theme.lampIntensity, step)
    lampGlow = blend(lampGlow, theme.lampGlowOpacity, step)
    galleryLight.intensity = 0.23 + lampPower * 0.47
    expWallLight.intensity = 0.22 + lampPower * 0.43
    catLight.intensity = 0.04 + lampPower * 0.35
    catMat.emissiveIntensity = 0.07 + lampGlow * 0.68
    globeSphereMat.emissiveIntensity = 0.12 + lampGlow * 0.45
    companionMat.color.lerp(tint.set(theme.id === 'night' ? '#dfd0c2' : '#ffffff'), step)
    wallSunPatchMat.color.lerp(tint.set(theme.blindStripeColor), step)
    floorSunPatchMat.color.copy(wallSunPatchMat.color)
    wallSunPatchMat.opacity = blend(wallSunPatchMat.opacity, theme.blindStripeOpacity, step)
    floorSunPatchMat.opacity = wallSunPatchMat.opacity * 0.82
    dustMat.color.lerp(tint.set(theme.dustColor), step)
    dustMat.opacity = blend(dustMat.opacity, theme.dustOpacity, step)
    life.setAmbience(lampGlow)
  }

  function syncClock() {
    const now = new Date()
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000
    const minutes = now.getMinutes() + seconds / 60
    const hours = (now.getHours() % 12) + minutes / 60
    const hands = furniture.clockHands
    hands.secondHand.rotation.z = -seconds * (Math.PI / 30)
    hands.minuteHand.rotation.z = -minutes * (Math.PI / 30)
    hands.hourHand.rotation.z = -hours * (Math.PI / 6)
  }

  function lampLevels(elapsed: number) {
    const deskPulse = reducedMotion ? 1 : 1 + 0.018 * Math.sin(elapsed * 0.84)
    const floorPulse = reducedMotion ? 1 : 1 + 0.014 * Math.sin(elapsed * 0.65 + 1.3)
    deskLampLight.intensity = lampPower * 0.24 * deskPulse
    floorLamp.light.intensity = lampPower * 0.52 * floorPulse
    lampShadeMat.emissiveIntensity = (0.07 + lampGlow * 0.86) * deskPulse
    floorLamp.shadeMat.emissiveIntensity = (0.025 + lampGlow * 0.44) * floorPulse
  }

  function setTimePeriod(period: TimePeriod) {
    theme = lightingThemes[period]
    skyPlaneMat.map = skyTextures[period]
    // Only the sun moves between presets. The two stationary lamps reuse their baked depth maps.
    sunLight.position.set(...theme.sunPosition)
    sunLight.shadow.needsUpdate = true
    transitionRemaining = reducedMotion ? 0 : 0.85
    if (reducedMotion) {
      applyTheme(1)
      lampLevels(0)
    }
  }

  // Interactive prop micro-animations
  let globeSpinVel = 0
  let guitarVib = 0
  let companionBounce = 0
  let radioPlaying = false

  setTimePeriod(initialPeriod)
  applyTheme(1)
  lampLevels(0)
  transitionRemaining = 0

  return {
    scene,
    interactiveMeshes,
    monitorScreenAnchor: desk.monitorScreenAnchor,
    resumeEaselAnchor: desk.resumeEaselAnchor,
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
    setLifeHover: life.setHover,
    toggleDoor: life.toggleDoor,
    shootBasketball: life.shootBasketball,
    rollSkate: life.rollSkate,
    consumingMotion: life.consumingMotion,
    tick(dt: number, elapsed: number) {
      syncClock()
      life.tick(dt, elapsed)
      let active = !reducedMotion
      if (transitionRemaining > 0) {
        const step = Math.min(dt / transitionRemaining, 1)
        transitionRemaining = Math.max(0, transitionRemaining - dt)
        applyTheme(step)
        active = true
      }
      lampLevels(elapsed)
      if (!reducedMotion) {
        desk.codeTexture.offset.y = (1.3 - (elapsed * 0.012) % 1) % 1
        updateSteam?.(elapsed)
        for (let i = 0; i < slats.length; i++) {
          slats[i].rotation.z = 0.35 + 0.023 * Math.sin(elapsed * 0.68 + i * 0.09)
        }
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
      } else if (!reducedMotion && companionMood === 'talking') {
        active = true
        companionMesh.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.022
      } else {
        companionMesh.position.y = 0
      }

      // Expressive blinking & talking pose animation when awake
      if (companionMood === 'sleeping') {
        drawCharacterPose('sleep')
      } else if (companionMood === 'thinking') {
        drawCharacterPose('think')
      } else if (companionMood === 'talking') {
        const talkBeat = reducedMotion || Math.floor(elapsed * 5.2) % 2 === 0
        drawCharacterPose(talkBeat ? 'talk' : 'neutral')
      } else {
        const blinkCycle = elapsed % 3.6
        if (!reducedMotion && blinkCycle > 3.44) {
          active = true
          drawCharacterPose('blink')
        } else {
          drawCharacterPose('neutral')
        }
      }

      if (radioPlaying && !reducedMotion) {
        active = true
        const s = 1 + Math.sin(elapsed * 9) * 0.025
        radio.scale.set(s, s, 1)
      } else {
        radio.scale.set(1, 1, 1)
      }

      if (reducedMotion) return active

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
      disposed = true
      for (const item of disposables) item.dispose()
    },
  }
}
