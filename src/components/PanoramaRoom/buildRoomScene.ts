import {
  AdditiveBlending, AmbientLight, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide,
  Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, Object3D, PlaneGeometry,
  PointLight, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Texture, Vector3,
} from 'three'
import type { WindowWind } from './sound'
import { batchFurniture } from './batchFurniture'
import { configureShadow, shadowFurniture } from './roomShadows'
import { createFurniture } from './createFurniture'
import { createDeskSetup, type DeskSurfaceAnchor } from './createDeskSetup'
import { mountLifeProps } from './life/mountLife'
import type { LifePropId } from './life/params'
import { lightingThemes, type TimePeriod } from '../../config/roomZones'
import type { CompanionMood } from '../../services/companionApi'
import { readingLamp, readingSeat, roomPalette, shiroSeat } from './roomPalette'
import { roomModel } from './roomModel'
import { cloneToonFinish, createRoomToon } from './roomToon'
import { createFloorTexture, createGlobeTexture, createWallpaperTexture, createWindowBackdropTexture } from './textures'
import { createShinkaiDecor } from './createShinkaiDecor'
import { createPhotoGallery } from './createPhotoGallery'
import { createProjector } from './createProjector'
import { createWindowCurtains, type CurtainSide } from './createWindowCurtains'

export type InteractivePropId = 'lamp' | 'desk-lamp' | 'shiro-lamp' | 'globe' | 'companion' | LifePropId

export type PropHit = { label: string } & (
  { id: InteractivePropId; curtain?: never } | { id?: never; curtain: CurtainSide }
)

export interface BuiltRoomScene {
  scene: Scene
  raycastMeshes: Mesh[]
  curtains: Pick<ReturnType<typeof createWindowCurtains>, 'planeX' | 'travel' | 'getOpening' | 'setOpening' | 'toggle'>
  setPixelRatio: (ratio: number) => void
  deskSurfaces: ReadonlyMap<string, DeskSurfaceAnchor>
  setCompactExhibits: (compact: boolean) => void
  setTimePeriod: (period: TimePeriod) => void
  setCompanionMood: (mood: CompanionMood) => void
  spinGlobe: () => void
  nudgeCompanion: () => void
  setHover: (id: InteractivePropId | null) => void
  toggleDeskLamp: () => boolean
  toggleDoor: () => boolean
  rollSkate: () => boolean
  consumingMotion: () => boolean
  tick: (dt: number, elapsed: number, windowVisible: boolean) => boolean
  dispose: () => void
}

export const ROOM_SIZE = {
  width: 7.6,
  height: 3.4,
  depth: 7.6,
  eyeY: 1.5,
} as const

export function buildRoomScene(maxAnisotropy: number, shadowSize: 1024 | 2048, reducedMotion: boolean, initialPeriod: TimePeriod, wake: () => void, wind: WindowWind): BuiltRoomScene {
  const scene = new Scene()
  scene.background = new Color(roomPalette.wall)
  const disposables: Array<{ dispose: () => void }> = []
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item)
    return item
  }

  const { width: W, height: H, depth: D } = ROOM_SIZE
  const halfW = W / 2
  const halfD = D / 2
  const windowRect = { x: halfW, zMin: -1.55, zMax: 1.25, yMin: 1.18, yMax: 2.78 }
  const toon = createRoomToon(track, windowRect)
  const { finish } = toon
  const { rounded } = roomModel(track, finish)

  const hoverMaterials = new Map<InteractivePropId, Map<MeshToonMaterial, MeshToonMaterial>>()
  function tagInteractive(root: Object3D, id: InteractivePropId, label: string) {
    const materials = new Map<MeshToonMaterial, MeshToonMaterial>()
    hoverMaterials.set(id, materials)
    root.traverse(node => {
      if (!(node instanceof Mesh) || !(node.material instanceof MeshToonMaterial)) return
      if (node.material.transparent && !node.userData.hitTest) return
      const original = node.material
      if (!original.userData.lampEmissive) {
        let material = materials.get(original)
        if (!material) {
          material = cloneToonFinish(original, track)
          material.emissive.set(roomPalette.highlight)
          material.emissiveIntensity = 0
          materials.set(original, material)
        }
        node.material = material
      }
      node.userData.interactiveId = id
      node.userData.interactiveLabel = label
    })
  }

  let hoveredId: InteractivePropId | null = null
  function setHover(id: InteractivePropId | null) {
    if (id === hoveredId) return
    if (hoveredId) for (const material of hoverMaterials.get(hoveredId)!.values()) material.emissiveIntensity = 0
    hoveredId = id
    if (id) for (const material of hoverMaterials.get(id)!.values()) material.emissiveIntensity = 0.22
  }

  const wallMat = finish('#FFFFFF', { style: 'wallpaper', map: track(createWallpaperTexture(maxAnisotropy)) })
  const floorMat = finish('#FFFFFF', { style: 'floor', map: track(createFloorTexture(maxAnisotropy)) })
  const baseboardMat = finish(roomPalette.baseboard, { style: 'wall' })
  const woodMat = finish(roomPalette.wood)

  const floor = new Mesh(track(new PlaneGeometry(W, D)), floorMat)
  floor.name = 'room-floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const ceiling = new Mesh(track(new PlaneGeometry(W, D)), finish('#FFF6DC', { style: 'wallpaper' }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = H
  ceiling.receiveShadow = true
  scene.add(ceiling)

  function wall(width: number, height: number, x: number, y: number, z: number, yaw: number) {
    const geometry = track(new PlaneGeometry(width, height))
    const uv = geometry.getAttribute('uv')
    const horizontalCenter = x * Math.cos(yaw) - z * Math.sin(yaw)
    const dotSpacing = 0.195
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index,
        (horizontalCenter + (uv.getX(index) - 0.5) * width) / dotSpacing,
        (y + (uv.getY(index) - 0.5) * height) / dotSpacing,
      )
    }
    const surface = new Mesh(geometry, wallMat)
    surface.rotation.y = yaw
    surface.position.set(x, y, z)
    surface.receiveShadow = true
    scene.add(surface)
  }

  wall(W, H, 0, H / 2, -halfD, 0)
  wall(W, H, 0, H / 2, halfD, Math.PI)
  wall(D, H, -halfW, H / 2, 0, Math.PI / 2)

  const trimDepth = 0.054
  const trimHeight = 0.115
  const trimGeo = rounded([W, trimHeight, trimDepth], 0.005)
  const trimLip = rounded([W, 0.018, trimDepth + 0.012], 0.006)
  const lipMat = finish('#FFE5B4', { style: 'wall' })
  function baseboard(x: number, z: number, yaw: number) {
    const trim = new Mesh(trimGeo, baseboardMat)
    trim.rotation.y = yaw
    trim.position.set(x, trimHeight / 2, z)
    trim.receiveShadow = true
    const lip = new Mesh(trimLip, lipMat)
    lip.rotation.y = yaw
    lip.position.set(x, trimHeight, z)
    lip.receiveShadow = true
    lip.userData.noOutline = true
    scene.add(trim, lip)
  }
  baseboard(0, -halfD, 0)
  baseboard(0, halfD, Math.PI)
  baseboard(-halfW, 0, Math.PI / 2)
  baseboard(halfW, 0, -Math.PI / 2)

  const { zMin: winZMin, zMax: winZMax, yMin: winYMin, yMax: winYMax } = windowRect
  const winW = winZMax - winZMin
  const winH = winYMax - winYMin
  const winZ = (winZMin + winZMax) / 2
  const winY = (winYMin + winYMax) / 2
  for (const [width, height, y, z] of [
    [D, winYMin, winYMin / 2, 0],
    [D, H - winYMax, (H + winYMax) / 2, 0],
    [winZMin + halfD, winH, winY, (winZMin - halfD) / 2],
    [halfD - winZMax, winH, winY, (winZMax + halfD) / 2],
  ]) {
    wall(width, height, halfW, y, z, -Math.PI / 2)
  }

  const skyTextures: Record<TimePeriod, Texture> = {
    morning: track(createWindowBackdropTexture('morning', maxAnisotropy)),
    afternoon: track(createWindowBackdropTexture('afternoon', maxAnisotropy)),
    night: track(createWindowBackdropTexture('night', maxAnisotropy)),
  }
  const skyMat = finish('#FFFFFF', { map: skyTextures[initialPeriod], style: 'flat' })
  const sky = new Mesh(track(new PlaneGeometry(6.8, 3.5)), skyMat)
  sky.rotation.y = -Math.PI / 2
  sky.position.set(halfW + 0.95, winY, winZ)
  scene.add(sky)

  const windowFrame = new Group()
  const sill = new Mesh(rounded([0.22, 0.055, winW + 0.1], 0.009), woodMat)
  sill.position.set(halfW - 0.045, winYMin, winZ)
  windowFrame.add(sill)
  const header = new Mesh(rounded([0.10, 0.055, winW + 0.09], 0.009), woodMat)
  header.position.set(halfW - 0.02, winYMax, winZ)
  windowFrame.add(header)
  const mullionGeo = rounded([0.08, winH, 0.046], 0.008)
  for (const z of [winZMin, winZ, winZMax]) {
    const mullion = new Mesh(mullionGeo, woodMat)
    mullion.position.set(halfW - 0.018, winY, z)
    windowFrame.add(mullion)
  }
  shadowFurniture(windowFrame)
  scene.add(windowFrame)

  const furniture = createFurniture(track, finish, track(createGlobeTexture(maxAnisotropy)), maxAnisotropy, wake)
  const desk = createDeskSetup(track, finish, maxAnisotropy)
  shadowFurniture(furniture.root)
  shadowFurniture(desk.root)
  const photoGallery = createPhotoGallery(track, finish, maxAnisotropy, wake)
  scene.add(furniture.root, desk.root, desk.wallSheet, photoGallery.root)

  // Soft floor contact shadows grounding major furniture & door threshold
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = 128
  shadowCanvas.height = 128
  const sctx = shadowCanvas.getContext('2d')!
  const sgrad = sctx.createRadialGradient(64, 64, 10, 64, 64, 62)
  sgrad.addColorStop(0, 'rgba(34, 24, 42, 0.72)')
  sgrad.addColorStop(0.58, 'rgba(34, 24, 42, 0.36)')
  sgrad.addColorStop(1, 'rgba(34, 24, 42, 0)')
  sctx.fillStyle = sgrad
  sctx.fillRect(0, 0, 128, 128)
  const contactTex = track(new CanvasTexture(shadowCanvas))
  contactTex.colorSpace = SRGBColorSpace

  const contactGeo = track(new PlaneGeometry(1, 1))
  function addContactShadow(x: number, y: number, z: number, w: number, d: number, rotY = 0, opacity = 0.24) {
    const mat = track(new MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity,
      depthWrite: false,
    }))
    const plane = new Mesh(contactGeo, mat)
    plane.rotation.order = 'YXZ'
    plane.rotation.x = -Math.PI / 2
    plane.rotation.y = rotY
    plane.position.set(x, y, z)
    plane.scale.set(w, d, 1)
    plane.renderOrder = 1
    plane.userData.noOutline = true
    scene.add(plane)
  }
  // Contact on the rug is baked into UV1. Only the uncovered floor needs this shadow.
  addContactShadow(0, 0.002, -3.13, 3.46, 1.48, 0, 0.54)
  addContactShadow(0, 0.004, 3.32, 2.74, 0.78, 0, 0.30)          // Credenza
  addContactShadow(2.80, 0.004, 2.60, 2.04, 2.34, 0, 0.32)       // Bed
  addContactShadow(1.59, 0.004, 3.53, 0.64, 0.56, 0, 0.26)       // Nightstand
  addContactShadow(3.07, 0.004, -0.15, 1.37, 3.02, 0, 0.28)      // Study desk
  addContactShadow(2.06, 0.004, -0.52, 0.68, 0.68, 1.18, 0.24)   // Desk chair
  addContactShadow(3.17, 0.004, -1.67, 0.62, 0.43, 0.06, 0.24)   // PC tower
  const carpetY = readingSeat[1] + 0.002
  const seatYaw = Math.atan2(-readingSeat[0], -readingSeat[2])
  addContactShadow(readingSeat[0] - 0.06, carpetY, readingSeat[2] + 0.05, 1.00, 0.55, seatYaw, 0.32)
  addContactShadow(readingSeat[0], carpetY, readingSeat[2], 0.65, 0.19, seatYaw, 0.56)
  addContactShadow(shiroSeat[0], carpetY, shiroSeat[2], 0.56, 0.21, furniture.shiroLamp.root.rotation.y, 0.56)
  addContactShadow(readingLamp[0], carpetY, readingLamp[2], 0.58, 0.58, 0, 0.54)
  addContactShadow(3.08, 0.004, -3.72, 1.02, 0.22, 0, 0.22)      // Door threshold

  const life = mountLifeProps(track, finish, reducedMotion)
  scene.add(life.root)
  tagInteractive(desk.deskLamp, 'desk-lamp', '台灯 · 调节灯臂')
  tagInteractive(furniture.floorLamp.lamp, 'lamp', '阅读灯 · 切换房间光影')
  tagInteractive(furniture.shiroLamp.root, 'shiro-lamp', '小白夜灯 · 切换房间光影')
  tagInteractive(furniture.globe, 'globe', '转动地球仪')
  tagInteractive(life.door, 'door', '开门联系')
  tagInteractive(life.skate, 'skate', '滑一下')

  scene.add(createProjector(track, finish))

  const companionGroup = new Group()
  const portraitHeight = 1.17
  companionGroup.position.set(readingSeat[0], readingSeat[1] + portraitHeight * 0.464, readingSeat[2])
  companionGroup.lookAt(0, companionGroup.position.y, 0)
  scene.add(companionGroup)

  const charCanvas = document.createElement('canvas')
  charCanvas.width = 384
  charCanvas.height = 480
  const charCtx = charCanvas.getContext('2d', { willReadFrequently: true })!
  const charTex = track(new Texture(charCanvas))
  charTex.colorSpace = SRGBColorSpace
  charTex.anisotropy = maxAnisotropy

  const companionMat = finish('#FFFFFF', {
    map: charTex,
    style: 'flat',
    transparent: true,
    alphaTest: 0.06,
    side: DoubleSide,
  })
  const companionMesh = new Mesh(track(new PlaneGeometry(portraitHeight * 0.8, portraitHeight)), companionMat)
  companionGroup.add(companionMesh)
  companionMesh.userData.hitTest = (u: number, v: number) => {
    const x = Math.min(383, Math.floor(u * 384))
    const y = Math.min(479, Math.floor((1 - v) * 480))
    return charCtx.getImageData(x, y, 1, 1).data[3] >= 24
  }
  tagInteractive(companionGroup, 'companion', '和小男孩对话')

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

  const dustCount = 24
  const dustMat = finish('#FFFFFF', { style: 'flat', transparent: true, depthWrite: false })
  const dust = track(new InstancedMesh(track(new CircleGeometry(0.0065, 10)), dustMat, dustCount))
  dust.name = 'room-dust'
  const mote = new Object3D()
  const motes = Array.from({ length: dustCount }, (_, i) => {
    const angle = (i / dustCount) * Math.PI * 2 + (i % 7) * 0.31
    const radius = 1.65 + ((i * 37) % 100) / 100 * 1.75
    return [Math.cos(angle) * radius, 0.55 + ((i * 53) % 100) / 100 * 2.25, Math.sin(angle) * radius]
  })
  function updateDust(elapsed: number) {
    motes.forEach(([x, y, z], i) => {
      mote.position.set(x, y + Math.sin(elapsed * 0.25 + i * 1.37) * 0.13, z)
      mote.lookAt(0, ROOM_SIZE.eyeY, 0)
      mote.updateMatrix()
      dust.setMatrixAt(i, mote.matrix)
    })
    dust.instanceMatrix.needsUpdate = true
  }
  updateDust(0)
  scene.add(dust)

  let theme = lightingThemes[initialPeriod]
  const ambient = new AmbientLight(theme.ambientColor, theme.ambientIntensity)
  const hemisphere = new HemisphereLight(theme.skyColor, theme.groundColor, theme.fillIntensity)
  const sun = track(new DirectionalLight(theme.sunColor, theme.sunIntensity))
  sun.position.set(...theme.sunPosition)
  sun.target.position.set(...theme.sunTarget)
  configureShadow(sun, shadowSize, -0.00042, 0.011)
  sun.shadow.radius = 2.4 * shadowSize / 1024
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 5.0, bottom: -5.0, near: 0.1, far: 15 })
  sun.shadow.camera.updateProjectionMatrix()

  const decor = createShinkaiDecor(track, finish, windowRect)
  const curtains = createWindowCurtains(track, finish, windowRect, maxAnisotropy)
  toon.curtainX.value = curtains.planeX
  toon.curtainOpening.value = curtains.lightOpening
  scene.add(decor.root, curtains.root)

  const companionLight = track(new PointLight('#FFE2B8', 0.45, 2.4, 2))
  companionLight.position.set(readingSeat[0] + 0.30, 1.78, readingSeat[2])
  const windowBounce = track(new PointLight(theme.windowBounceColor, theme.windowBounceIntensity, 12.5, 1.25))
  windowBounce.position.set(2.35, 1.92, -0.15)
  // Keep the table and cushions legible with a short-range fill.
  const loungeBounce = track(new PointLight('#FFE1AE', 0, 2.45, 1.45))
  loungeBounce.position.set(-0.18, 1.66, -1.98)
  scene.add(ambient, hemisphere, sun, sun.target, companionLight, windowBounce, loungeBounce)

  // Soft additive warm glow sprites around the room lamps
  const haloCanvas = document.createElement('canvas')
  haloCanvas.width = 128
  haloCanvas.height = 128
  const hctx = haloCanvas.getContext('2d')!
  const hgrad = hctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  hgrad.addColorStop(0, 'rgba(255, 238, 194, 0.95)')
  hgrad.addColorStop(0.32, 'rgba(255, 198, 118, 0.48)')
  hgrad.addColorStop(0.7, 'rgba(255, 168, 86, 0.14)')
  hgrad.addColorStop(1, 'rgba(255, 150, 70, 0)')
  hctx.fillStyle = hgrad
  hctx.fillRect(0, 0, 128, 128)
  const haloTex = track(new CanvasTexture(haloCanvas))
  haloTex.colorSpace = SRGBColorSpace

  function addLampHalo(pos: [number, number, number], size: number, parent: Object3D = scene) {
    const mat = track(new SpriteMaterial({
      map: haloTex,
      color: '#FFD79A',
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }))
    const sprite = new Sprite(mat)
    sprite.position.set(...pos)
    sprite.scale.set(size, size, 1)
    sprite.renderOrder = 6
    parent.add(sprite)
    return mat
  }

  const { shiroLamp } = furniture
  const glow = shiroLamp.light.getWorldPosition(new Vector3())
  // Keep the bottom of the billboard above the rug so it never clips across the paws.
  const shiroHalo = addLampHalo([glow.x, glow.y, glow.z], 0.68)
  const floorLampHalo = addLampHalo([readingLamp[0], 1.46, readingLamp[2]], 2.9)
  const bedsideHalo = addLampHalo([1.62, 0.62, 3.55], 0.62)
  const deskLampHalo = addLampHalo([0, 0.085, -0.095], 0.48, desk.deskLampLight)

  // Track daytime-boost emissive fabrics (bedding, rug, plushies) & gallery art prints so night feels genuinely dark
  const dayEmissiveMats: Array<{ mat: MeshToonMaterial; base: number }> = []
  const galleryPrintMats: MeshToonMaterial[] = []
  const seenMats = new Set<MeshToonMaterial>()
  scene.traverse(node => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshToonMaterial)) return
    const mat = node.material
    if (seenMats.has(mat)) return
    seenMats.add(mat)
    if (mat.userData.galleryPrint) {
      galleryPrintMats.push(mat)
    } else if (!mat.userData.lampEmissive && mat.emissiveIntensity > 0) {
      dayEmissiveMats.push({ mat, base: mat.emissiveIntensity })
    }
  })

  let transitionRemaining = 0
  const tint = new Color()
  const targetVec = sun.position.clone()
  const portraitDay = new Color('#FFFFFF')
  const portraitDusk = new Color('#FFE8CE')
  const portraitNight = new Color('#DEC3A9')
  const shiroDay = new Color('#FFFFFF')
  const shiroNight = new Color('#FFF7E8')
  const galleryDay = new Color('#FFFFFF')
  const galleryNight = new Color('#9B92A6')
  const orbDay = new Color('#F2E5C8')
  const orbNight = new Color('#FFF4C4')
  const bulbDay = new Color('#D8C8A6')
  const bulbNight = new Color('#FFE9B0')
  const blend = (from: number, to: number, fraction: number) => from + (to - from) * fraction
  function applyTheme(step: number) {
    const isNight = theme.id === 'night'
    ambient.color.lerp(tint.set(theme.ambientColor), step)
    ambient.intensity = blend(ambient.intensity, theme.ambientIntensity, step)
    hemisphere.color.lerp(tint.set(theme.skyColor), step)
    hemisphere.groundColor.lerp(tint.set(theme.groundColor), step)
    hemisphere.intensity = blend(hemisphere.intensity, theme.fillIntensity, step)
    sun.color.lerp(tint.set(theme.sunColor), step)
    sun.intensity = blend(sun.intensity, theme.sunIntensity, step)
    windowBounce.color.lerp(tint.set(theme.windowBounceColor), step)
    windowBounce.intensity = blend(windowBounce.intensity, theme.windowBounceIntensity, step)

    targetVec.set(...theme.sunPosition)
    const posMoved = sun.position.distanceToSquared(targetVec) > 1e-5
    sun.position.lerp(targetVec, step)
    targetVec.set(...theme.sunTarget)
    const tgtMoved = sun.target.position.distanceToSquared(targetVec) > 1e-5
    sun.target.position.lerp(targetVec, step)
    if (posMoved || tgtMoved || step === 1) {
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      sun.shadow.needsUpdate = true
      const sunX = sun.position.x - sun.target.position.x
      toon.sunSlope.value.set(
        (sun.position.y - sun.target.position.y) / sunX,
        (sun.position.z - sun.target.position.z) / sunX,
      )
    }

    toon.daylight.value = Math.min(1, sun.intensity / 1.42)
    toon.shadeColor.lerp(tint.set(theme.toonShadeColor), step)
    toon.lightColor.lerp(tint.set(theme.toonLightColor), step)

    // Scale self-lit textile emissive down at night so bed, rug, and plushies respond to warm room lamps
    const dayEmissiveScale = 0.08 + 0.92 * toon.daylight.value
    for (const entry of dayEmissiveMats) {
      entry.mat.emissiveIntensity = entry.base * dayEmissiveScale
    }
    for (const mat of galleryPrintMats) {
      mat.color.copy(galleryNight).lerp(galleryDay, toon.daylight.value)
    }

    const dayPortrait = theme.id === 'afternoon' ? portraitDusk : portraitDay
    companionMesh.material.color.copy(portraitNight).lerp(dayPortrait, toon.daylight.value)
    companionLight.intensity = blend(companionLight.intensity, isNight ? 0.95 : 0.35, step)

    const readingLight = furniture.floorLamp.light
    readingLight.intensity = blend(readingLight.intensity, theme.readingIntensity * 0.58, step)
    furniture.floorLamp.shadeMat.emissiveIntensity = blend(
      furniture.floorLamp.shadeMat.emissiveIntensity,
      isNight ? 0.56 : theme.id === 'afternoon' ? 0.14 : 0.02,
      step,
    )

    desk.deskLampLight.intensity = blend(desk.deskLampLight.intensity, theme.accentLampIntensity * 0.52, step)
    desk.deskLampShadeMat.emissiveIntensity = blend(
      desk.deskLampShadeMat.emissiveIntensity,
      isNight ? 0.38 : theme.id === 'afternoon' ? 0.1 : 0,
      step,
    )
    desk.deskLampBulbMat.color.lerp(isNight ? bulbNight : bulbDay, step)

    const { bedsideLamp } = furniture
    bedsideLamp.light.intensity = blend(bedsideLamp.light.intensity, theme.accentLampIntensity * 0.95, step)
    bedsideLamp.orbMat.color.lerp(isNight ? orbNight : orbDay, step)

    loungeBounce.intensity = blend(loungeBounce.intensity, isNight ? 1.58 : 1.18, step)

    const targetHalo = isNight ? 1 : theme.id === 'afternoon' ? 0.24 : 0
    shiroLamp.light.intensity = blend(shiroLamp.light.intensity, 0.34 * targetHalo, step)
    shiroLamp.material.color.lerp(isNight ? shiroNight : shiroDay, step)
    shiroHalo.opacity = blend(shiroHalo.opacity, 0.43 * targetHalo, step)
    floorLampHalo.opacity = blend(floorLampHalo.opacity, 0.07 + 0.24 * targetHalo, step)
    bedsideHalo.opacity = blend(bedsideHalo.opacity, 0.56 * targetHalo, step)
    deskLampHalo.opacity = blend(deskLampHalo.opacity, 0.44 * targetHalo, step)

    dustMat.color.lerp(tint.set(theme.dustColor), step)
    dustMat.opacity = blend(dustMat.opacity, theme.dustOpacity, step)
    curtains.material.color.lerp(tint.set(isNight ? '#737B9E' : '#FFF8EF'), step)
  }

  function setTimePeriod(period: TimePeriod) {
    theme = lightingThemes[period]
    skyMat.map = skyTextures[period]
    transitionRemaining = reducedMotion ? 0 : 0.85
    if (reducedMotion) applyTheme(1)
  }

  let globeSpinVel = 0
  let companionBounce = 0
  let lampTarget = 0
  let lampTilt = 0
  let propMoving = false
  applyTheme(1)

  function collectSolids() {
    const solids: Mesh[] = []
    scene.traverse(node => {
      if (node instanceof Mesh && node.name !== 'toon-outline' &&
        (node.material instanceof MeshToonMaterial || node.material instanceof MeshStandardMaterial) &&
        (!node.material.transparent || node.userData.hitTest)) solids.push(node)
    })
    return solids
  }
  for (const mesh of collectSolids()) toon.outline(mesh)
  batchFurniture(scene, track, finish)
  const raycastMeshes = collectSolids()

  return {
    scene,
    raycastMeshes,
    curtains,
    setPixelRatio: (ratio) => { toon.pixelRatio.value = ratio },
    deskSurfaces: desk.surfaces,
    setCompactExhibits: photoGallery.setCompact,
    setTimePeriod,
    setCompanionMood(mood: CompanionMood) {
      companionMood = mood
      if (mood === 'sleeping') drawCharacterPose('sleep')
      else if (mood === 'thinking') drawCharacterPose('think')
      else drawCharacterPose('neutral')
      if (!reducedMotion) companionBounce = mood === 'waking' || mood === 'happy' ? 1 : 0.45
    },
    spinGlobe() {
      if (reducedMotion) furniture.globeSphere.rotation.y += Math.PI / 3
      else globeSpinVel = 7.5
    },
    nudgeCompanion() {
      if (!reducedMotion) companionBounce = 1
    },
    setHover,
    toggleDeskLamp() {
      lampTarget = 1 - lampTarget
      return Boolean(lampTarget)
    },
    toggleDoor: life.toggleDoor,
    rollSkate: life.rollSkate,
    consumingMotion: () => propMoving,
    tick(dt: number, elapsed: number, windowVisible: boolean) {
      propMoving = life.tick(dt)
      if (lampTarget !== lampTilt) {
        const step = reducedMotion ? 1 : Math.min(1, dt * 3.2)
        lampTilt += Math.sign(lampTarget - lampTilt) * Math.min(step, Math.abs(lampTarget - lampTilt))
        desk.tiltLamp(lampTilt * lampTilt * (3 - 2 * lampTilt))
        sun.shadow.needsUpdate = true
        propMoving = lampTilt !== lampTarget || propMoving
      }
      let active = !reducedMotion
      if (transitionRemaining > 0) {
        const step = Math.min(dt / transitionRemaining, 1)
        transitionRemaining = Math.max(0, transitionRemaining - dt)
        applyTheme(step)
        active = true
      }
      if (globeSpinVel > 0.02) {
        active = true
        furniture.globeSphere.rotation.y += globeSpinVel * dt
        globeSpinVel *= Math.exp(-2.1 * dt)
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

      if (!reducedMotion) {
        updateDust(elapsed)
        if (windowVisible) {
          const air = wind.sample(elapsed)
          decor.tick(elapsed, air.wind, air.swing)
          curtains.tick(elapsed, air.wind)
        }
      }
      return active
    },
    dispose() {
      disposed = true
      for (const item of disposables) item.dispose()
    },
  }
}
