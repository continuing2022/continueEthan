import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js'
import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react'
import { createPortal } from 'react-dom'
import type { CardId } from '../../config/cards'
import type { TimePeriod } from '../../config/roomZones'
import { content } from '../../pages/content'
import type { CompanionMood } from '../../services/companionApi'
import {
  buildRoomScene,
  ROOM_SIZE,
  type BuiltRoomScene,
  type InteractivePropId,
  type PropHit,
} from './buildRoomScene'
import {
  clampPitch,
  roomPanoramaLayout,
  roomVerticalFovDeg,
  saveRoomView,
  signedAngle,
  turnDistance,
} from './panoramaMath'
import {
  DeskProjectPanel,
  DeskResumeSheet,
  ExperienceProjection,
  NotesCards,
  ProjectFrameCard,
  type ExhibitSelection,
} from './WallExhibits'
import { experienceProjection, readingSeat, roomPalette } from './roomPalette'
import { deskDrawers } from './createDeskSetup'
import type { CurtainSide } from './createWindowCurtains'

export interface PanoramaStageHandle {
  turnTo: (yaw: number, pitch?: number) => void
  nudge: (dYaw: number, dPitch: number) => void
  spinGlobe: () => void
  nudgeCompanion: () => void
  setCompanionMood: (mood: CompanionMood) => void
  toggleDoor: () => boolean
  toggleCurtains: () => boolean
  rollSkate: () => boolean
  getAngles: () => { yaw: number; pitch: number }
}

interface SlotDef {
  key: string
  pos: readonly [number, number, number]
  rot: readonly [number, number, number]
  scale: number
}

const SLOT_DEFS: readonly SlotDef[] = [
  { key: 'project-0', pos: [-1.12, 1.55, -3.765], rot: [0, 0, 0], scale: 0.0024 },
  { key: 'project-1', pos: [0, 1.55, -3.765], rot: [0, 0, 0], scale: 0.0024 },
  { key: 'project-2', pos: [1.12, 1.55, -3.765], rot: [0, 0, 0], scale: 0.0024 },
  { key: 'experience', pos: experienceProjection.center, rot: [0, Math.PI, 0], scale: experienceProjection.scale },
  { key: 'notes', pos: [-3.755, 1.64, -0.39], rot: [0, Math.PI / 2, 0], scale: 0.00365 },
  { key: 'companion-bubble', pos: [readingSeat[0] + 0.04, 1.38, readingSeat[2] + 0.18], rot: [0, 1.99, 0], scale: 0.0024 },
]

export function PanoramaStage({
  initialYaw,
  initialPitch,
  period,
  reducedMotion,
  companionLine,
  companionMood,
  chatOpen,
  modalOpen,
  stageRef,
  onViewChange,
  onSelectExhibit,
  onNavigateSection,
  onPropTrigger,
  onToggleCurtains,
  onOpenChat,
  onWebGLStatus,
}: {
  initialYaw: number
  initialPitch: number
  period: TimePeriod
  reducedMotion: boolean
  companionLine: string | null
  companionMood: CompanionMood
  chatOpen: boolean
  modalOpen: boolean
  stageRef?: Ref<PanoramaStageHandle>
  onViewChange: (yaw: number, pitch: number) => void
  onSelectExhibit: (sel: ExhibitSelection, turnToSection?: boolean) => void
  onNavigateSection: (section: CardId, entryId?: string) => void
  onPropTrigger: (id: InteractivePropId) => void
  onToggleCurtains: () => void
  onOpenChat: () => void
  onWebGLStatus: (available: boolean) => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const webglHostRef = useRef<HTMLDivElement>(null)
  const cssHostRef = useRef<HTMLDivElement>(null)
  const builtRef = useRef<BuiltRoomScene | null>(null)
  const [hoveredProp, setHoveredProp] = useState<(PropHit & { x: number; y: number }) | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [diaryPortrait, setDiaryPortrait] = useState(false)
  const [curtainDragging, setCurtainDragging] = useState(false)

  // Persistent DOM portals mounted inside CSS3DObjects
  const slots = useMemo(() => {
    if (typeof document === 'undefined') return []
    const keys = [...SLOT_DEFS.map(def => def.key), 'desk-projects', 'desk-resume', ...deskDrawers.map(({ section }) => `drawer-${section}`)]
    return keys.map(key => {
      const el = document.createElement('div')
      el.className = `css3d-slot css3d-slot--${key}`
      if (key === 'experience') {
        el.style.width = `${experienceProjection.width}px`
        el.style.height = `${experienceProjection.height}px`
      }
      const obj = new CSS3DObject(el)
      el.style.pointerEvents = 'none'
      const def = SLOT_DEFS.find(slot => slot.key === key)
      if (def) {
        obj.rotation.order = 'YXZ'
        obj.position.set(...def.pos)
        obj.rotation.set(...def.rot)
        obj.scale.setScalar(def.scale)
      }
      return { key, el, obj }
    })
  }, [])

  // Mutable camera motion state so 60fps loop never triggers React re-renders per pixel
  const motionState = useRef({
    yaw: initialYaw,
    pitch: clampPitch(initialPitch),
    velYaw: 0,
    velPitch: 0,
    springActive: false,
    targetYaw: initialYaw,
    targetPitch: clampPitch(initialPitch),
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    dragging: false,
    dragPointerId: -1,
    lastX: 0,
    lastY: 0,
    travel: 0,
    suppressClickUntil: 0,
  })

  const wakeLoopRef = useRef<() => void>(() => {})
  const renderNowRef = useRef<(forceProjection?: boolean, forceNotify?: boolean) => void>(() => {})

  useImperativeHandle(stageRef, () => ({
    turnTo(yaw: number, pitch = 0) {
      const st = motionState.current
      const delta = turnDistance(st.yaw, yaw)
      if (reducedMotion) {
        st.yaw = signedAngle(st.yaw + delta)
        st.pitch = clampPitch(pitch)
        st.springActive = false
        st.velYaw = 0
        st.velPitch = 0
        renderNowRef.current(true, true)
      } else {
        st.targetYaw = st.yaw + delta
        st.targetPitch = clampPitch(pitch)
        st.springActive = true
        st.velYaw = 0
        st.velPitch = 0
      }
      wakeLoopRef.current()
    },
    nudge(dYaw: number, dPitch: number) {
      const st = motionState.current
      if (reducedMotion) {
        st.yaw = signedAngle(st.yaw + dYaw)
        st.pitch = clampPitch(st.pitch + dPitch)
        st.springActive = false
        renderNowRef.current(true, true)
      } else {
        const baseYaw = st.springActive ? st.targetYaw : st.yaw
        const basePitch = st.springActive ? st.targetPitch : st.pitch
        st.targetYaw = baseYaw + dYaw
        st.targetPitch = clampPitch(basePitch + dPitch)
        st.springActive = true
      }
      wakeLoopRef.current()
    },
    spinGlobe: () => {
      builtRef.current?.spinGlobe()
      wakeLoopRef.current()
    },
    nudgeCompanion: () => {
      builtRef.current?.nudgeCompanion()
      wakeLoopRef.current()
    },
    setCompanionMood: (mood: CompanionMood) => {
      builtRef.current?.setCompanionMood(mood)
      wakeLoopRef.current()
    },
    toggleDoor: () => {
      const opening = builtRef.current?.toggleDoor() ?? false
      wakeLoopRef.current()
      return opening
    },
    toggleCurtains: () => {
      const opened = builtRef.current?.curtains.toggle() ?? false
      wakeLoopRef.current()
      return opened
    },
    rollSkate: () => {
      const started = builtRef.current?.rollSkate() ?? false
      wakeLoopRef.current()
      return started
    },
    getAngles: () => ({
      yaw: signedAngle(motionState.current.yaw),
      pitch: clampPitch(motionState.current.pitch),
    }),
  }))

  // Keep latest callbacks in refs for event listeners
  const callbacksRef = useRef({ onViewChange, onPropTrigger, onWebGLStatus, modalOpen })
  callbacksRef.current = { onViewChange, onPropTrigger, onWebGLStatus, modalOpen }

  useEffect(() => {
    builtRef.current?.setTimePeriod(period)
    wakeLoopRef.current()
  }, [period])

  useEffect(() => {
    if (modalOpen) {
      setHoveredProp(null)
      builtRef.current?.setHover(null)
    }
    renderNowRef.current(true, false)
    wakeLoopRef.current()
  }, [modalOpen])

  useEffect(() => {
    builtRef.current?.setCompanionMood(companionMood)
    wakeLoopRef.current()
  }, [companionMood])

  useEffect(() => {
    const webglHost = webglHostRef.current
    const cssHost = cssHostRef.current
    const root = rootRef.current
    if (!webglHost || !cssHost || !root) return

    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
    if (!gl) {
      callbacksRef.current.onWebGLStatus(false)
      return
    }

    const compactDisplay = window.matchMedia('(any-pointer: coarse)').matches ||
      (window.devicePixelRatio > 1 && Math.min(window.screen.width, window.screen.height) <= 820)
    const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true })
    const displayPixelRatio = () => Math.min(window.devicePixelRatio || 1, compactDisplay ? 1.5 : 2)
    renderer.setPixelRatio(displayPixelRatio())
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.02

    const cssRenderer = new CSS3DRenderer()
    cssRenderer.domElement.className = 'css3d-renderer-root'
    cssRenderer.domElement.style.pointerEvents = 'none'
    const innerView = cssRenderer.domElement.firstElementChild as HTMLElement | null
    if (innerView) innerView.style.pointerEvents = 'none'

    const built = buildRoomScene(Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      compactDisplay ? 1024 : 2048, reducedMotion, period, wakeLoop)
    built.setCompanionMood(companionMood)
    builtRef.current = built

    const cssScene = new Scene()
    const deskCorners = new Map<string, Vector3[]>()
    for (const slot of slots) {
      const surface = built.deskSurfaces.get(slot.key)
      if (surface) {
        // Both renderers use the same physical plane. Lay out the portal in millimetres.
        surface.face.updateWorldMatrix(true, false)
        surface.face.matrixWorld.decompose(slot.obj.position, slot.obj.quaternion, slot.obj.scale)
        // A wall sheet can be partly visible on a phone while its centre is off-screen.
        const corners = [-1, 1].flatMap(x => [-1, 1].map(y =>
          new Vector3(x * surface.width / 2, y * surface.height / 2, 0).applyMatrix4(surface.face.matrixWorld),
        ))
        deskCorners.set(slot.key, corners)
        slot.obj.scale.multiplyScalar(0.001)
        slot.el.style.width = `${surface.width * 1000}px`
        slot.el.style.height = `${surface.height * 1000}px`
      }
      cssScene.add(slot.obj)
    }

    const camera = new PerspectiveCamera(58, 16 / 9, 0.1, 30)
    camera.rotation.order = 'YXZ'
    camera.position.set(0, ROOM_SIZE.eyeY, 0)

    webglHost.appendChild(canvas)
    cssHost.appendChild(cssRenderer.domElement)

    const camForward = new Vector3()
    const toSlot = new Vector3()
    const slotNdc = new Vector3()
    const slotCornerNdc = new Vector3()
    let lastNotifiedYaw = Number.NaN
    let lastNotifiedPitch = Number.NaN
    let saveTimer: number | undefined

    let lastCameraYaw = NaN
    let lastCameraPitch = NaN
    let lastCameraX = NaN
    let lastCameraY = NaN
    function renderCurrentFrame(forceProjection = false, forceNotify = false) {
      const st = motionState.current
      const effYaw = st.yaw + (reducedMotion ? 0 : st.parallaxX * 1.35)
      const effPitch = clampPitch(st.pitch + (reducedMotion ? 0 : st.parallaxY * 0.85))
      const cameraX = reducedMotion ? 0 : st.parallaxX * 0.045
      const cameraY = ROOM_SIZE.eyeY + (reducedMotion ? 0 : st.parallaxY * 0.03)
      if (!forceProjection && !forceNotify && effYaw === lastCameraYaw && effPitch === lastCameraPitch &&
        cameraX === lastCameraX && cameraY === lastCameraY) {
        renderer.render(built.scene, camera)
        return
      }
      lastCameraYaw = effYaw
      lastCameraPitch = effPitch
      lastCameraX = cameraX
      lastCameraY = cameraY
      const yawRad = (effYaw * Math.PI) / 180
      const pitchRad = (effPitch * Math.PI) / 180

      // On narrow screens the west wall spans both the reading nook and notes.
      const baseFov = roomVerticalFovDeg(camera.aspect, roomPanoramaLayout)
      const westFov = 2 * Math.atan(0.84 / camera.aspect) * 180 / Math.PI
      const westWeight = Math.max(0, 1 - Math.abs(turnDistance(effYaw, -90)) / 42)
      const blend = westWeight * westWeight * (3 - 2 * westWeight)
      const fov = baseFov + Math.max(0, westFov - baseFov) * blend
      if (camera.fov !== fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }

      camera.rotation.y = -yawRad
      camera.rotation.x = pitchRad
      camera.position.set(cameraX, cameraY, 0)
      camera.updateMatrixWorld()

      // Cull CSS3D slots behind the camera and mark off-screen slots inert so Tab never jumps off-screen
      camForward.set(
        Math.sin(yawRad) * Math.cos(pitchRad),
        Math.sin(pitchRad),
        -Math.cos(yawRad) * Math.cos(pitchRad),
      )
      for (const s of slots) {
        toSlot.subVectors(s.obj.position, camera.position).normalize()
        const dot = toSlot.dot(camForward)
        slotNdc.copy(s.obj.position).project(camera)
        const corners = deskCorners.get(s.key)
        const visibleCorner = dot > 0.34 && corners?.some(point => {
          slotCornerNdc.copy(point).project(camera)
          return Math.abs(slotCornerNdc.x) < 1 && Math.abs(slotCornerNdc.y) < 1 && Math.abs(slotCornerNdc.z) < 1
        })
        const inViewFrustum = visibleCorner || dot > 0.18 && Math.abs(slotNdc.x) < 1.65 && Math.abs(slotNdc.y) < 1.65
        const isOnScreen =
          !callbacksRef.current.modalOpen &&
          dot > 0.34 &&
          (visibleCorner || (Math.abs(slotNdc.x) <= 1.06 && Math.abs(slotNdc.y) <= 1.06))
        s.obj.visible = inViewFrustum
        s.el.style.visibility = inViewFrustum ? 'visible' : 'hidden'
        s.el.inert = !isOnScreen
        s.el.setAttribute('aria-hidden', String(!isOnScreen))
      }

      renderer.render(built.scene, camera)
      cssRenderer.render(cssScene, camera)

      const wrappedYaw = signedAngle(st.yaw)
      if (
        forceNotify ||
        Number.isNaN(lastNotifiedYaw) ||
        Math.abs(turnDistance(lastNotifiedYaw, wrappedYaw)) >= 0.2 ||
        Math.abs(lastNotifiedPitch - st.pitch) >= 0.2
      ) {
        lastNotifiedYaw = wrappedYaw
        lastNotifiedPitch = st.pitch
        callbacksRef.current.onViewChange(wrappedYaw, clampPitch(st.pitch))
        window.clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => saveRoomView(wrappedYaw, st.pitch), 180)
      }
    }
    renderNowRef.current = renderCurrentFrame

    const diarySlot = slots.find(slot => slot.key === 'notes')
    const diaryLayout = SLOT_DEFS.find(slot => slot.key === 'notes')!
    let firstFrame = true
    function resize() {
      if (!root) return
      const width = root.clientWidth
      const height = root.clientHeight
      if (!width || !height) return
      const aspect = width / height
      if (diarySlot) {
        const portrait = width <= 600 && aspect < 1
        setDiaryPortrait(portrait)
        diarySlot.obj.scale.setScalar(portrait ? 0.0056 : diaryLayout.scale)
        diarySlot.obj.position.set(...diaryLayout.pos)
        if (portrait) {
          diarySlot.obj.position.y = 1.68
          diarySlot.obj.position.z = -0.29
        }
      }
      camera.aspect = aspect
      camera.fov = roomVerticalFovDeg(aspect, roomPanoramaLayout)
      camera.updateProjectionMatrix()
      const pixelRatio = displayPixelRatio()
      renderer.setPixelRatio(pixelRatio)
      built.setPixelRatio(pixelRatio)
      renderer.setSize(width, height, false)
      cssRenderer.setSize(width, height)
      renderCurrentFrame(true)
      if (firstFrame) {
        firstFrame = false
        callbacksRef.current.onWebGLStatus(true)
      }
    }

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let ambientOnly = false
    let propHovered = false

    function stepFrame(now: number) {
      rafId = 0
      if (document.hidden) return
      // Render slow ambient changes at 24 Hz. Pointer and keyboard input wake full-rate frames.
      if (ambientOnly && now - lastTime < 1000 / 24 - 0.5) {
        rafId = window.requestAnimationFrame(stepFrame)
        return
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      elapsed += dt
      lastTime = now
      const st = motionState.current
      let moving = st.dragging
      let snapped = false

      if (st.springActive && !st.dragging) {
        if (propHovered) clearHover()
        const diffYaw = st.targetYaw - st.yaw
        const diffPitch = st.targetPitch - st.pitch
        const ease = 1 - Math.exp(-7.2 * dt)
        st.yaw += diffYaw * ease
        st.pitch = clampPitch(st.pitch + diffPitch * ease)
        if (Math.abs(diffYaw) < 0.12 && Math.abs(diffPitch) < 0.08) {
          st.yaw = signedAngle(st.targetYaw)
          st.pitch = clampPitch(st.targetPitch)
          st.springActive = false
          snapped = true
        } else {
          moving = true
        }
      } else if (!st.dragging) {
        if (Math.abs(st.velYaw) > 0.12 || Math.abs(st.velPitch) > 0.08) {
          st.yaw += st.velYaw * dt
          st.pitch = clampPitch(st.pitch + st.velPitch * dt)
          const damp = Math.exp(-5.8 * dt)
          st.velYaw *= damp
          st.velPitch *= damp
          moving = true
        } else {
          st.velYaw = 0
          st.velPitch = 0
          st.yaw = signedAngle(st.yaw)
        }
      }

      // Gentle cursor micro-parallax
      const pStep = 1 - Math.exp(-6.5 * dt)
      if (!reducedMotion && (
        Math.abs(st.targetParallaxX - st.parallaxX) > 0.002 ||
        Math.abs(st.targetParallaxY - st.parallaxY) > 0.002
      )) {
        st.parallaxX += (st.targetParallaxX - st.parallaxX) * pStep
        st.parallaxY += (st.targetParallaxY - st.parallaxY) * pStep
        moving = true
      }

      const sceneAnimating = built.tick(dt, elapsed)
      if (built.consumingMotion()) moving = true
      ambientOnly = !moving && !reducedMotion
      renderCurrentFrame(snapped, snapped)

      if (moving || sceneAnimating) {
        rafId = window.requestAnimationFrame(stepFrame)
      }
    }

    function wakeLoop() {
      ambientOnly = false
      if (!rafId && !document.hidden) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(stepFrame)
      }
    }
    function onVisibilityChange() {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      } else {
        wakeLoop()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    wakeLoopRef.current = wakeLoop

    // 3D Prop Raycasting
    const raycaster = new Raycaster()
    const ndc = new Vector2()
    const curtainPlane = new Plane(new Vector3(1, 0, 0), -built.curtains.planeX)
    const curtainPoint = new Vector3()
    let curtainDrag: { pointerId: number; side: CurtainSide; startZ: number; opening: number } | null = null

    function setPointerRay(clientX: number, clientY: number) {
      if (!root) return null
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return null
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      return raycaster.ray
    }

    function raycastProp(clientX: number, clientY: number): PropHit | null {
      if (!setPointerRay(clientX, clientY)) return null
      const hits = raycaster.intersectObjects(built.raycastMeshes, false)
      const first = hits.find(hit => {
        const test = hit.object.userData.hitTest
        return !test || (hit.uv && test(hit.uv.x, hit.uv.y))
      })?.object
      if (first?.userData.curtainSide) {
        return { curtain: first.userData.curtainSide, label: '窗帘 · 左右拖动' }
      }
      if (!first?.userData.interactiveId) return null
      return { id: first.userData.interactiveId, label: first.userData.interactiveLabel }
    }

    // Pointer drag-to-look & click guard
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const st = motionState.current
      if (st.dragging || curtainDrag || callbacksRef.current.modalOpen) return
      const target = e.target as HTMLElement | null
      if (target?.closest('.pano-curtain-key')) return
      const side = target?.closest('button, a, .desk-surface') ? undefined : raycastProp(e.clientX, e.clientY)?.curtain
      const start = side && raycaster.ray.intersectPlane(curtainPlane, curtainPoint)
      if (side && start) {
        curtainDrag = { pointerId: e.pointerId, side, startZ: start.z, opening: built.curtains.getOpening(side) }
        root.setPointerCapture(e.pointerId)
        st.springActive = false
        st.velYaw = 0
        st.velPitch = 0
        st.targetParallaxX = st.parallaxX
        st.targetParallaxY = st.parallaxY
        setCurtainDragging(true)
        clearHover()
        return
      }

      st.dragging = true
      st.springActive = false
      st.dragPointerId = e.pointerId
      st.lastX = e.clientX
      st.lastY = e.clientY
      st.velYaw = 0
      st.velPitch = 0
      st.travel = 0
    }

    const onPointerMove = (e: PointerEvent) => {
      if (curtainDrag) {
        if (e.pointerId !== curtainDrag.pointerId) return
        const point = setPointerRay(e.clientX, e.clientY)?.intersectPlane(curtainPlane, curtainPoint)
        if (point) {
          const direction = curtainDrag.side === 'left' ? -1 : 1
          const delta = direction * (point.z - curtainDrag.startZ) / built.curtains.travel
          built.curtains.setOpening(curtainDrag.side, curtainDrag.opening + delta)
          wakeLoop()
        }
        return
      }

      const st = motionState.current
      const rect = root.getBoundingClientRect()
      if (rect.width && rect.height) {
        st.targetParallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        st.targetParallaxY = -((e.clientY - rect.top) / rect.height - 0.5) * 2
      }

      if (st.dragging && e.pointerId === st.dragPointerId) {
        const dx = e.clientX - st.lastX
        const dy = e.clientY - st.lastY
        st.lastX = e.clientX
        st.lastY = e.clientY
        st.travel += Math.hypot(dx, dy)

        if (st.travel >= 5 && !isDragging) setIsDragging(true)

        const width = Math.max(320, rect.width)
        const height = Math.max(320, rect.height)
        const fovV = camera.fov
        const fovH = fovV * (width / height)
        const dYaw = (-dx / width) * Math.min(105, fovH) * 1.06
        const dPitch = (dy / height) * fovV * 0.58

        st.yaw += dYaw
        st.pitch = clampPitch(st.pitch + dPitch)
        st.velYaw = reducedMotion ? 0 : dYaw * 42
        st.velPitch = reducedMotion ? 0 : dPitch * 28
        clearHover()
        return
      }

      // Hover check on 3D props when not over a DOM exhibit button
      const overDomInteractive = (e.target as HTMLElement | null)?.closest?.('button, a, .desk-surface')
      if (overDomInteractive || e.pointerType === 'touch' || callbacksRef.current.modalOpen || !root.contains(e.target as Node)) {
        clearHover()
      } else {
        const hit = raycastProp(e.clientX, e.clientY)
        built.setHover(hit?.id ?? null)
        propHovered = Boolean(hit)
        setHoveredProp(hit ? { ...hit, x: e.clientX, y: e.clientY } : null)
      }
      wakeLoop()
    }

    const finishPointer = (e: PointerEvent) => {
      const st = motionState.current
      if (curtainDrag?.pointerId === e.pointerId) {
        curtainDrag = null
        setCurtainDragging(false)
        st.suppressClickUntil = performance.now() + 180
        return
      }
      if (!st.dragging || e.pointerId !== st.dragPointerId) return
      const wasDrag = st.travel >= 6
      st.dragging = false
      st.dragPointerId = -1
      setIsDragging(false)
      if (wasDrag || e.type === 'pointercancel') {
        st.suppressClickUntil = performance.now() + 180
      } else {
        const overDomInteractive = (e.target as HTMLElement | null)?.closest?.('button, a, .desk-surface')
        if (!overDomInteractive) {
          const hit = raycastProp(e.clientX, e.clientY)
          if (hit?.id) callbacksRef.current.onPropTrigger(hit.id)
        }
      }
      wakeLoop()
    }

    const clearHover = () => {
      propHovered = false
      setHoveredProp(null)
      built.setHover(null)
      wakeLoop()
    }

    // Suppress click on CSS3D cards if user was actually dragging the panorama
    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() < motionState.current.suppressClickUntil) {
        e.stopPropagation()
        e.preventDefault()
      }
    }

    // Gentle horizontal trackpad / wheel rotation support
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < 1 && Math.abs(e.deltaY) < 1) return
      e.preventDefault()
      if (curtainDrag) return
      clearHover()
      const st = motionState.current
      st.springActive = false
      const primaryHorizontal = Math.abs(e.deltaX) >= Math.abs(e.deltaY)
      if (primaryHorizontal) {
        st.yaw += e.deltaX * 0.08
      } else {
        st.yaw += e.deltaY * 0.065
      }
      wakeLoop()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(root)
    root.addEventListener('pointerdown', onPointerDown)
    root.addEventListener('pointerleave', clearHover)
    root.addEventListener('lostpointercapture', finishPointer)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', finishPointer)
    window.addEventListener('pointercancel', finishPointer)
    root.addEventListener('click', onClickCapture, true)
    root.addEventListener('wheel', onWheel, { passive: false })

    resize()
    wakeLoop()

    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(saveTimer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      wakeLoopRef.current = () => {}
      renderNowRef.current = () => {}
      builtRef.current = null
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('pointerleave', clearHover)
      root.removeEventListener('lostpointercapture', finishPointer)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', finishPointer)
      window.removeEventListener('pointercancel', finishPointer)
      root.removeEventListener('click', onClickCapture, true)
      root.removeEventListener('wheel', onWheel)
      canvas.remove()
      cssRenderer.domElement.remove()
      built.dispose()
      renderer.dispose()
    }
  }, [reducedMotion, slots])

  const openDeskExhibit = (selection: ExhibitSelection) => onSelectExhibit(selection, false)
  const slotMap = useMemo(() => new Map(slots.map((s) => [s.key, s.el])), [slots])

  return (
    <div
      ref={rootRef}
      className="pano-stage"
      style={{ '--room-highlight': roomPalette.highlight, '--room-ink': roomPalette.ink } as CSSProperties}
      data-dragging={isDragging || curtainDragging || undefined}
      data-prop-hover={hoveredProp?.id ? 'true' : undefined}
      data-curtain-hover={hoveredProp?.curtain || undefined}
      aria-hidden={modalOpen || undefined}
    >
      <div ref={webglHostRef} className="pano-stage__webgl" />
      <div ref={cssHostRef} className="pano-stage__css3d" />
      <button
        type="button"
        className="pano-curtain-key"
        tabIndex={modalOpen ? -1 : 0}
        aria-keyshortcuts="C"
        onClick={onToggleCurtains}
      >
        🪟 拉开或合上窗帘 (C)
      </button>

      {hoveredProp && !isDragging && (
        <div
          className="prop-tooltip"
          style={{ left: `${hoveredProp.x}px`, top: `${hoveredProp.y}px` }}
        >
          {hoveredProp.label}
        </div>
      )}

      {/* Portal crisp React UI exhibits directly onto the 3D walls & desk */}
      {content.projects.slice(0, 3).map((proj, idx) => {
        const host = slotMap.get(`project-${idx}`)
        return host
          ? createPortal(
              <ProjectFrameCard
                entry={proj}
                onOpen={onSelectExhibit}
                onNavigateSection={onNavigateSection}
              />,
              host,
            )
          : null
      })}

      {slotMap.get('desk-resume') &&
        createPortal(
          <DeskResumeSheet onNavigateSection={onNavigateSection} />,
          slotMap.get('desk-resume')!,
        )}

      {slotMap.get('desk-projects') &&
        createPortal(<DeskProjectPanel onOpen={openDeskExhibit} />, slotMap.get('desk-projects')!)}

      {deskDrawers.map(({ label, section }) => {
        const host = slotMap.get(`drawer-${section}`)
        return host && createPortal(
          <button type="button" className="desk-surface desk-drawer" aria-label={`打开${label}抽屉`} onClick={() => openDeskExhibit({ section })}>
            <span>{label}</span>
          </button>, host, section,
        )
      })}

      {slotMap.get('experience') &&
        createPortal(
          <ExperienceProjection onOpen={onSelectExhibit} onNavigateSection={onNavigateSection} />,
          slotMap.get('experience')!,
        )}

      {slotMap.get('notes') &&
        createPortal(
          <NotesCards portrait={diaryPortrait} onOpen={onSelectExhibit} onNavigateSection={onNavigateSection} />,
          slotMap.get('notes')!,
        )}

      {slotMap.get('companion-bubble') &&
        createPortal(
          <div className="companion-callout">
            {companionLine ? (
              <button
                type="button"
                className="companion-bubble"
                data-visible="true"
                onClick={onOpenChat}
              >
                <p>{companionLine}</p>
                <span className="companion-bubble__cta">打开对话面板 💬</span>
              </button>
            ) : !chatOpen ? (
              <button
                type="button"
                className="companion-invite-pill"
                onClick={onOpenChat}
              >
                <span className="companion-invite-pill__dot" data-awake={companionMood !== 'sleeping' || undefined} />
                <span>{companionMood === 'sleeping' ? '💤 戳醒小男孩聊聊' : '💬 和小男孩对话'}</span>
              </button>
            ) : (
              <div className="companion-status-pill">
                {companionMood === 'thinking'
                  ? '💭 正在思考…'
                  : companionMood === 'talking'
                    ? '✨ 正在回答你…'
                    : '👀 正在听你说'}
              </div>
            )}
          </div>,
          slotMap.get('companion-bubble')!,
        )}
    </div>
  )
}
