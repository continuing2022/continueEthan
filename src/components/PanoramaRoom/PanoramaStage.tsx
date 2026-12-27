import {
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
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
import type { CompanionMood } from '../../services/companionApi'
import { createRoomRenderer, prepareRoom } from './prepareRoom'
import {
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
  ExperienceTimeline,
  type ExhibitSelection,
} from './WallExhibits'
import { NotesWall } from './NotesWall'
import { ProjectProjection } from './ProjectProjection'
import { experienceWallLayout, projectProjection, readingSeat, roomPalette } from './roomPalette'
import { deskDrawers, deskScreen, resumeSheet } from './createDeskSetup'
import type { WindowWind } from './sound'
import type { CurtainSide } from './createWindowCurtains'
import './wallExhibits.css'

export interface PanoramaStageHandle {
  turnTo: (yaw: number, pitch?: number) => void
  nudge: (dYaw: number, dPitch: number) => void
  spinGlobe: () => void
  nudgeCompanion: () => void
  setCompanionMood: (mood: CompanionMood) => void
  toggleDeskLamp: () => boolean
  toggleCurtains: () => boolean
  getAngles: () => { yaw: number; pitch: number }
}

interface SlotDef {
  key: string
  pos: readonly [number, number, number]
  rot: readonly [number, number, number]
  scale: number
}

const notesWall: SlotDef = { key: 'notes', pos: [0, 2.00, -3.777], rot: [0, 0, 0], scale: 0.003 }
const experienceWall: SlotDef = {
  key: 'experience', pos: experienceWallLayout.center, rot: [0, Math.PI / 2, 0], scale: experienceWallLayout.scale,
}
const SLOT_DEFS: readonly SlotDef[] = [
  notesWall,
  { key: 'projection', pos: projectProjection.center, rot: [0, Math.PI, 0], scale: projectProjection.scale },
  experienceWall,
  { key: 'companion-bubble', pos: [readingSeat[0], 1.245, readingSeat[2]], rot: [0, Math.atan2(-readingSeat[0], -readingSeat[2]), 0], scale: 0.0029 },
]

export function PanoramaStage({
  initialYaw,
  initialPitch,
  wind,
  period,
  reducedMotion,
  companionLine,
  companionMood,
  chatOpen,
  modalOpen,
  gameActive,
  gameFocused,
  suspendInlineGame,
  stageRef,
  onViewChange,
  onSelectExhibit,
  onNavigateSection,
  onPropTrigger,
  onToggleCurtains,
  onOpenChat,
  onGameActiveChange,
  onGameFocusChange,
  onOpenGameFallbackFullscreen,
  onGameNativeFullscreenChange,
  onWebGLStatus,
}: {
  initialYaw: number
  initialPitch: number
  wind: WindowWind
  period: TimePeriod
  reducedMotion: boolean
  companionLine: string | null
  companionMood: CompanionMood
  chatOpen: boolean
  modalOpen: boolean
  gameActive: boolean
  gameFocused: boolean
  suspendInlineGame: boolean
  stageRef?: Ref<PanoramaStageHandle>
  onViewChange: (yaw: number, pitch: number) => void
  onSelectExhibit: (sel: ExhibitSelection, turnToSection?: boolean) => void
  onNavigateSection: (section: CardId, entryId?: string) => void
  onPropTrigger: (id: InteractivePropId) => void
  onToggleCurtains: () => void
  onOpenChat: () => void
  onGameActiveChange: (active: boolean) => void
  onGameFocusChange: (focused: boolean) => void
  onOpenGameFallbackFullscreen: () => void
  onGameNativeFullscreenChange: (active: boolean) => void
  onWebGLStatus: (available: boolean) => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const webglHostRef = useRef<HTMLDivElement>(null)
  const cssHostRef = useRef<HTMLDivElement>(null)
  const builtRef = useRef<BuiltRoomScene | null>(null)
  const [hoveredProp, setHoveredProp] = useState<(PropHit & { x: number; y: number }) | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [compactExhibits, setCompactExhibits] = useState(false)
  const [ready, setReady] = useState(false)
  const [projectionActive, setProjectionActive] = useState(false)
  const [curtainDragging, setCurtainDragging] = useState(false)

  // Persistent DOM portals mounted inside CSS3DObjects
  const slots = useMemo(() => {
    if (typeof document === 'undefined') return []
    const keys = [...SLOT_DEFS.map(def => def.key), 'desk-projects', 'desk-resume', ...deskDrawers.map(({ section }) => `drawer-${section}`)]
    return keys.map(key => {
      const el = document.createElement('div')
      el.className = `css3d-slot css3d-slot--${key}`
      if (key === 'projection') {
        el.style.width = `${projectProjection.width}px`
        el.style.height = `${projectProjection.height}px`
      } else if (key === 'desk-projects' || key === 'desk-resume') {
        const surface = key === 'desk-projects' ? deskScreen : resumeSheet
        el.style.width = `${surface.width * 1000}px`
        el.style.height = `${surface.height * 1000}px`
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
      return { key, el, obj, visible: undefined as boolean | undefined, active: undefined as boolean | undefined }
    })
  }, [])

  // Mutable camera motion state so 60fps loop never triggers React re-renders per pixel
  const motionState = useRef({
    yaw: initialYaw,
    pitch: clampPitch(initialPitch),
    wheelYaw: 0,
    velYaw: 0,
    velPitch: 0,
    springActive: false,
    targetYaw: initialYaw,
    targetPitch: clampPitch(initialPitch),
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    monitorZoom: 0,
    dragging: false,
    dragPointerId: -1,
    lastX: 0,
    lastY: 0,
    travel: 0,
    suppressClickUntil: 0,
  })

  const wakeLoopRef = useRef<() => void>(() => {})
  const renderNowRef = useRef<(forceProjection?: boolean, forceNotify?: boolean) => void>(() => {})
  const monitorTargetRef = useRef<{ yaw: number; pitch: number; dist: number; worldW: number; worldH: number } | null>(null)
  const beforeFocus = useRef<{ yaw: number; pitch: number } | null>(null)
  const gameFocusedRef = useRef(gameFocused)
  gameFocusedRef.current = gameFocused

  useImperativeHandle(stageRef, () => ({
    turnTo(yaw: number, pitch = 0) {
      if (gameFocusedRef.current) {
        beforeFocus.current = null
        callbacksRef.current.onGameFocusChange(false)
      }
      const st = motionState.current
      st.wheelYaw = 0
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
      if (gameFocusedRef.current) {
        beforeFocus.current = null
        callbacksRef.current.onGameFocusChange(false)
      }
      const st = motionState.current
      st.wheelYaw = 0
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
    toggleDeskLamp: () => {
      const tilted = builtRef.current?.toggleDeskLamp() ?? false
      wakeLoopRef.current()
      return tilted
    },
    toggleCurtains: () => {
      const opened = builtRef.current?.curtains.toggle() ?? false
      wind.setOpening(opened ? 1 : 0)
      wakeLoopRef.current()
      return opened
    },
    getAngles: () => ({
      yaw: signedAngle(motionState.current.yaw),
      pitch: clampPitch(motionState.current.pitch),
    }),
  }))

  // Keep latest callbacks in refs for event listeners
  const callbacksRef = useRef({ onViewChange, onPropTrigger, onWebGLStatus, onGameFocusChange, modalOpen, period, companionMood })
  callbacksRef.current = { onViewChange, onPropTrigger, onWebGLStatus, onGameFocusChange, modalOpen, period, companionMood }

  useEffect(() => {
    const st = motionState.current
    if (gameFocused) {
      beforeFocus.current ??= { yaw: st.yaw, pitch: st.pitch }
      st.wheelYaw = 0
      st.targetParallaxX = 0
      st.targetParallaxY = 0
      const target = monitorTargetRef.current
      if (target) {
        const delta = turnDistance(st.yaw, target.yaw)
        if (reducedMotion) {
          st.yaw = signedAngle(st.yaw + delta)
          st.pitch = clampPitch(target.pitch)
          st.monitorZoom = 1
          st.springActive = false
          st.velYaw = 0
          st.velPitch = 0
          renderNowRef.current(true, true)
        } else {
          st.targetYaw = st.yaw + delta
          st.targetPitch = clampPitch(target.pitch)
          st.springActive = true
          st.velYaw = 0
          st.velPitch = 0
        }
      }
    } else {
      const restore = beforeFocus.current
      beforeFocus.current = null
      if (restore) {
        st.targetYaw = st.yaw + turnDistance(st.yaw, restore.yaw)
        st.targetPitch = restore.pitch
        st.springActive = !reducedMotion
        if (reducedMotion) {
          st.yaw = restore.yaw
          st.pitch = restore.pitch
        }
      }
      if (reducedMotion) {
        st.monitorZoom = 0
        renderNowRef.current(true, Boolean(restore))
      }
    }
    wakeLoopRef.current()
  }, [gameFocused, reducedMotion])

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
    const compactDisplay = window.matchMedia('(any-pointer: coarse)').matches ||
      (window.devicePixelRatio > 1 && Math.min(window.screen.width, window.screen.height) <= 820)
    const controller = new AbortController()
    const { signal } = controller
    let renderer: WebGLRenderer | undefined
    let detach: (() => void) | undefined
    setReady(false)
    setProjectionActive(false)

    // Lay out the heavier panels in separate frames behind the loading screen.
    // CSS3DRenderer takes ownership on the first live frame.
    const panels = ['experience', 'desk-projects', 'notes', 'desk-resume']
    let layoutFrame = 0
    function preparePanel() {
      const key = panels.shift()
      const slot = slots.find(s => s.key === key)
      if (!slot || !cssHost) return
      const { el } = slot
      el.inert = true
      el.setAttribute('aria-hidden', 'true')
      el.style.visibility = el.style.transform = ''
      cssHost.appendChild(el)
      if (panels.length) layoutFrame = requestAnimationFrame(preparePanel)
    }
    preparePanel()
    for (const { el } of slots) {
      for (const image of el.querySelectorAll('img')) void image.decode().catch(() => {})
    }
    const initialPeriod = callbacksRef.current.period
    const start = async () => {
      const current = createRoomRenderer(canvas)
      renderer = current
      const built = await prepareRoom(current, compactDisplay, reducedMotion, initialPeriod,
        () => wakeLoopRef.current(), wind, signal)
      if (signal.aborted) return
      cancelAnimationFrame(layoutFrame)
      if (initialPeriod !== callbacksRef.current.period) built.setTimePeriod(callbacksRef.current.period)
      detach = attachRoom(root, webglHost, cssHost, current, built, compactDisplay)
    }
    void start().catch(error => {
      if (signal.aborted) return
      console.warn('Could not prepare the panorama', error)
      callbacksRef.current.onWebGLStatus(false)
    })
    return () => {
      cancelAnimationFrame(layoutFrame)
      detach?.()
      for (const { el } of slots) el.remove()
      controller.abort()
      renderer?.dispose()
    }
  }, [reducedMotion, slots, wind])

  function attachRoom(
    root: HTMLDivElement, webglHost: HTMLDivElement, cssHost: HTMLDivElement,
    renderer: WebGLRenderer, built: BuiltRoomScene, compactDisplay: boolean,
  ) {
    const canvas = renderer.domElement
    const displayPixelRatio = () => Math.min(window.devicePixelRatio || 1, compactDisplay ? 1.5 : 2)
    const cssRenderer = new CSS3DRenderer()
    cssRenderer.domElement.className = 'css3d-renderer-root'
    // Focusing a transformed button must never scroll the exhibits away from the WebGL walls.
    cssRenderer.domElement.style.overflow = 'clip'
    cssRenderer.domElement.style.pointerEvents = 'none'
    const innerView = cssRenderer.domElement.firstElementChild as HTMLElement | null
    if (innerView) innerView.style.pointerEvents = 'none'

    const syncOpening = () => wind.setOpening((built.curtains.getOpening('left') + built.curtains.getOpening('right')) / 2)
    syncOpening()
    built.setCompanionMood(callbacksRef.current.companionMood)
    builtRef.current = built

    const cssScene = new Scene()
    const deskCorners = new Map<string, Vector3[]>()
    for (const slot of slots) {
      slot.visible = slot.active = undefined
      const surface = built.deskSurfaces.get(slot.key)
      if (surface) {
        // Both renderers use the same physical plane. Lay out the portal in millimetres.
        surface.face.updateWorldMatrix(true, false)
        surface.face.matrixWorld.decompose(slot.obj.position, slot.obj.quaternion, slot.obj.scale)
        if (slot.key === 'desk-projects') {
          const pos = new Vector3()
          const quat = new Quaternion()
          const scale = new Vector3()
          surface.face.matrixWorld.decompose(pos, quat, scale)
          const dx = pos.x
          const dy = pos.y - ROOM_SIZE.eyeY
          const dz = pos.z
          const horiz = Math.hypot(dx, dz)
          monitorTargetRef.current = {
            yaw: (Math.atan2(dx, -dz) * 180) / Math.PI,
            pitch: clampPitch((Math.atan2(dy, horiz) * 180) / Math.PI),
            dist: Math.hypot(horiz, dy),
            worldW: surface.width * scale.x,
            worldH: surface.height * scale.y,
          }
        }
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

    let lastNotification = 0
    let lastCameraYaw = NaN
    let lastCameraPitch = NaN
    let lastCameraX = NaN
    let lastCameraY = NaN
    let lastMonitorZoom = NaN
    const projectionSlot = slots.find(slot => slot.key === 'projection')
    let previousProjectionActive: boolean | undefined
    function updateProjection(active: boolean) {
      if (active === previousProjectionActive) return
      previousProjectionActive = active
      if (!active) projectionSlot?.el.querySelector('video')?.pause()
      setProjectionActive(active)
    }
    function renderCurrentFrame(forceProjection = false, forceNotify = false) {
      const st = motionState.current
      const zoomBlend = st.monitorZoom * st.monitorZoom * (3 - 2 * st.monitorZoom)
      const parallaxScale = reducedMotion ? 0 : 1 - zoomBlend
      const effYaw = st.yaw + parallaxScale * st.parallaxX * 1.35
      const effPitch = clampPitch(st.pitch + parallaxScale * st.parallaxY * 0.85)
      const cameraX = parallaxScale * st.parallaxX * 0.045
      const cameraY = ROOM_SIZE.eyeY + parallaxScale * st.parallaxY * 0.03
      if (!forceProjection && !forceNotify && effYaw === lastCameraYaw && effPitch === lastCameraPitch &&
        cameraX === lastCameraX && cameraY === lastCameraY && st.monitorZoom === lastMonitorZoom) {
        renderer.render(built.scene, camera)
        return
      }
      lastCameraYaw = effYaw
      lastCameraPitch = effPitch
      lastCameraX = cameraX
      lastCameraY = cameraY
      lastMonitorZoom = st.monitorZoom
      const yawRad = (effYaw * Math.PI) / 180
      const pitchRad = (effPitch * Math.PI) / 180

      // Let narrow screens fit the full exhibits when facing a wall.
      const baseFov = roomVerticalFovDeg(camera.aspect, roomPanoramaLayout)
      const wallYaw = [0, 180, -90].find(yaw => Math.abs(turnDistance(effYaw, yaw)) < 42)
      const wallWeight = wallYaw === undefined ? 0 : 1 - Math.abs(turnDistance(effYaw, wallYaw)) / 42
      const wallFov = 2 * Math.atan(0.59 / camera.aspect) * 180 / Math.PI
      const blend = wallWeight * wallWeight * (3 - 2 * wallWeight)
      let fov = baseFov + Math.max(0, wallFov - baseFov) * blend
      const monTarget = monitorTargetRef.current
      if (monTarget && zoomBlend > 0.001) {
        const neededHalfH = Math.max(
          (monTarget.worldH * 0.5) / (monTarget.dist * 0.72),
          (monTarget.worldW * 0.5) / (monTarget.dist * 0.84 * Math.max(0.45, camera.aspect)),
        )
        const focusFov = Math.min(fov, (2 * Math.atan(neededHalfH) * 180) / Math.PI)
        fov = fov + (focusFov - fov) * zoomBlend
      }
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
        if (s.visible !== inViewFrustum) {
          // Keep every portal attached and laid out even behind the camera.
          s.visible = inViewFrustum
          s.el.style.visibility = inViewFrustum ? 'visible' : 'hidden'
        }
        if (s.active !== isOnScreen) {
          s.active = isOnScreen
          s.el.inert = !isOnScreen
          s.el.setAttribute('aria-hidden', String(!isOnScreen))
        }
        if (s.key === 'projection') {
          updateProjection(!document.hidden && isOnScreen && Math.abs(turnDistance(effYaw, 180)) <= 35)
        }
      }

      renderer.render(built.scene, camera)
      cssRenderer.render(cssScene, camera)

      const wrappedYaw = signedAngle(st.yaw)
      if (
        forceNotify ||
        Number.isNaN(lastNotifiedYaw) ||
        (performance.now() - lastNotification >= 60 &&
          (Math.abs(turnDistance(lastNotifiedYaw, wrappedYaw)) >= 0.2 || Math.abs(lastNotifiedPitch - st.pitch) >= 0.2))
      ) {
        lastNotification = performance.now()
        lastNotifiedYaw = wrappedYaw
        lastNotifiedPitch = st.pitch
        callbacksRef.current.onViewChange(wrappedYaw, clampPitch(st.pitch))
        window.clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => saveRoomView(wrappedYaw, st.pitch), 180)
      }
    }
    renderNowRef.current = renderCurrentFrame

    const notesSlot = slots.find(slot => slot.key === 'notes')
    const experienceSlot = slots.find(slot => slot.key === 'experience')
    // Keep CSS3D at full resolution. Reduce the drawing buffer only during
    // sustained slow camera movement, and restore it as the camera settles.
    let fullRatio = displayPixelRatio()
    let slowFrames = 0
    let scaled = false
    function setQuality(reduce: boolean) {
      const ratio = reduce ? Math.max(0.8, fullRatio * 0.78) : fullRatio
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
      built.setPixelRatio(ratio)
      scaled = reduce
    }
    const lastSize = new Vector2()
    let firstFrame = true
    function resize() {
      const width = root.clientWidth
      const height = root.clientHeight
      if (!width || !height) return
      if (lastSize.x === width && lastSize.y === height && fullRatio === displayPixelRatio()) return
      lastSize.set(width, height)
      const aspect = width / height
      const compact = width <= 600 && aspect < 1
      // The offset beside the reading lamp needs more room than a portrait tablet has.
      const narrowWall = aspect < 1.2
      setCompactExhibits(compact)
      built.setCompactExhibits(narrowWall)
      if (notesSlot) {
        notesSlot.obj.scale.setScalar(compact ? 0.0037 : narrowWall ? 0.00285 : notesWall.scale)
        notesSlot.obj.position.y = notesWall.pos[1] + (compact ? 0.045 : 0)
      }
      if (experienceSlot) {
        experienceSlot.obj.position.set(...experienceWall.pos)
        if (narrowWall) experienceSlot.obj.position.z = experienceWallLayout.compactZ
      }
      camera.aspect = aspect
      camera.fov = roomVerticalFovDeg(aspect, roomPanoramaLayout)
      camera.updateProjectionMatrix()
      fullRatio = displayPixelRatio()
      setQuality(false)
      renderer.setSize(width, height, false)
      cssRenderer.setSize(width, height)
      renderCurrentFrame(true)
      if (firstFrame) {
        firstFrame = false
        setReady(true)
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
      if (document.hidden || callbacksRef.current.modalOpen) return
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

      if (st.wheelYaw && !st.dragging) {
        const step = st.wheelYaw * (1 - Math.exp(-22 * dt))
        st.wheelYaw -= step
        st.yaw += step
        if (Math.abs(st.wheelYaw) < 0.025) {
          st.yaw = signedAngle(st.yaw + st.wheelYaw)
          st.wheelYaw = 0
          snapped = true
        } else {
          moving = true
        }
      } else if (st.springActive && !st.dragging) {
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

      // Smooth monitor focus zoom for playing directly on the 3D display
      const targetZoom = gameFocusedRef.current ? 1 : 0
      if (reducedMotion) {
        if (st.monitorZoom !== targetZoom) {
          st.monitorZoom = targetZoom
          moving = true
        }
      } else if (Math.abs(targetZoom - st.monitorZoom) > 0.002) {
        st.monitorZoom += (targetZoom - st.monitorZoom) * (1 - Math.exp(-6.5 * dt))
        moving = true
      } else if (st.monitorZoom !== targetZoom) {
        st.monitorZoom = targetZoom
        snapped = true
      }

      // Gentle cursor micro-parallax (settled to center while focused on the desk monitor)
      if (gameFocusedRef.current) {
        st.targetParallaxX = 0
        st.targetParallaxY = 0
      }
      const pStep = 1 - Math.exp(-6.5 * dt)
      if (!reducedMotion && (
        Math.abs(st.targetParallaxX - st.parallaxX) > 0.002 ||
        Math.abs(st.targetParallaxY - st.parallaxY) > 0.002
      )) {
        st.parallaxX += (st.targetParallaxX - st.parallaxX) * pStep
        st.parallaxY += (st.targetParallaxY - st.parallaxY) * pStep
        moving = true
      }

      const halfWidth = Math.atan(camera.aspect * Math.tan(camera.fov * Math.PI / 360)) * 180 / Math.PI
      const nearWindow = Math.abs(turnDistance(st.yaw, 90)) < 30 + halfWidth
      const sceneAnimating = built.tick(dt, elapsed, nearWindow)
      if (built.consumingMotion()) moving = true
      if (!moving) {
        slowFrames = 0
        if (scaled) setQuality(false)
      } else if (!scaled && !ambientOnly) {
        slowFrames = dt > 0.024 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        if (slowFrames >= 6) setQuality(true)
      }
      const settled = !moving && !ambientOnly
      ambientOnly = !moving && !reducedMotion
      renderCurrentFrame(snapped, snapped || settled)

      if (moving || sceneAnimating) {
        rafId = window.requestAnimationFrame(stepFrame)
      }
    }

    function wakeLoop() {
      if (ambientOnly) lastTime = performance.now() - 1000 / 120
      ambientOnly = false
      if (!rafId && !document.hidden) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(stepFrame)
      }
    }
    function onVisibilityChange() {
      if (document.hidden) {
        updateProjection(false)
        window.cancelAnimationFrame(rafId)
        rafId = 0
      } else {
        renderCurrentFrame(true)
        wakeLoop()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    wakeLoopRef.current = wakeLoop

    // 3D Prop Raycasting
    const raycaster = new Raycaster()
    const hotspots = built.raycastMeshes.filter(mesh => mesh.userData.interactiveId || mesh.userData.curtainSide)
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
      // Most pointer positions miss every hotspot. Test occluders only on a candidate hit.
      if (!raycaster.intersectObjects(hotspots, false).length) return null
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
      if (target?.closest('.pano-curtain-key, video, iframe, .desk-game')) return
      st.wheelYaw = 0
      st.suppressClickUntil = 0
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
          syncOpening()
          wakeLoop()
        }
        return
      }

      const st = motionState.current
      const rect = root.getBoundingClientRect()
      if (rect.width && rect.height && !gameFocusedRef.current) {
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
        if (st.travel >= 6 && gameFocusedRef.current) {
          beforeFocus.current = null
          callbacksRef.current.onGameFocusChange(false)
        }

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
      if ((e.target as HTMLElement | null)?.closest?.('.desk-game, iframe')) return
      if (e.ctrlKey || (!e.deltaX && !e.deltaY) || callbacksRef.current.modalOpen) return
      e.preventDefault()
      if (curtainDrag || motionState.current.dragging) return
      if (gameFocusedRef.current) {
        beforeFocus.current = null
        callbacksRef.current.onGameFocusChange(false)
      }
      clearHover()
      const st = motionState.current
      st.springActive = false
      st.velYaw = st.velPitch = 0
      const horizontal = Math.abs(e.deltaX) >= Math.abs(e.deltaY)
      const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? root.clientHeight : 1
      const delta = (horizontal ? e.deltaX * 0.08 : e.deltaY * 0.065) * unit
      if (reducedMotion) st.yaw = signedAngle(st.yaw + delta)
      else st.wheelYaw += delta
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
    }
  }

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
      {!ready && <div className="pano-stage-loading" role="status">正在点亮 3D 小房间…</div>}
      <button
        type="button"
        className="pano-curtain-key"
        tabIndex={modalOpen ? -1 : 0}
        aria-keyshortcuts="C"
        onClick={onToggleCurtains}
      >
        🪟 拉开或合上窗帘 (C)
      </button>

      <button
        type="button"
        className="pano-curtain-key"
        tabIndex={modalOpen ? -1 : 0}
        onClick={() => onPropTrigger('desk-lamp')}
      >
        调节书桌台灯角度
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
      {slotMap.get('projection') &&
        createPortal(
          <ProjectProjection active={projectionActive} onViewProject={id => onNavigateSection('projects', id)} />,
          slotMap.get('projection')!,
        )}

      {slotMap.get('desk-resume') &&
        createPortal(
          <DeskResumeSheet onNavigateSection={onNavigateSection} />,
          slotMap.get('desk-resume')!,
        )}

      {slotMap.get('desk-projects') &&
        createPortal(
          <DeskProjectPanel
            onOpen={openDeskExhibit}
            gameActive={gameActive}
            gameFocused={gameFocused}
            suspendInlineGame={suspendInlineGame}
            onGameActiveChange={onGameActiveChange}
            onGameFocusChange={onGameFocusChange}
            onOpenFallbackFullscreen={onOpenGameFallbackFullscreen}
            onNativeFullscreenChange={onGameNativeFullscreenChange}
          />,
          slotMap.get('desk-projects')!,
        )}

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
          <ExperienceTimeline onOpen={openDeskExhibit} onNavigateSection={onNavigateSection} />,
          slotMap.get('experience')!,
        )}

      {slotMap.get('notes') &&
        createPortal(
          <NotesWall
            compact={compactExhibits}
            reducedMotion={reducedMotion}
            onRead={id => onNavigateSection('notes', id)}
            onNewNote={() => openDeskExhibit({ section: 'notes', draft: true })}
            onViewAll={() => onNavigateSection('notes')}
          />,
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
