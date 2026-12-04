import { cardList, type CardId } from '../../config/cards'
import { sceneConfig, type NormalizedPoint } from '../../config/scene'
import { isOpen, subjectOf, type NavState } from '../../state/homeMachine'
import { Camera, clamp, Spring, type CameraState, type SpatialPoint } from './camera'
import type { FrameClock } from './clock'
import type { Point, StageLayout } from './geometry'
import { createRoomBackground } from './roomBackground'

interface SceneInput {
  layout: StageLayout
  nav: NavState
  reduced: boolean
  readiness: () => number
  settled: (nav: NavState) => void
}

// Each card travels the same curve in either direction. Height, depth and
// departure beat are authored per entrance.
const paths = {
  projects:   { beat: 0,    lift: .34, depth: -26 },
  experience: { beat: .16,  lift: .22, depth: -42 },
  notes:      { beat: .24,  lift: .50, depth: 24 },
  resume:     { beat: .085, lift: .38, depth: 38 },
}

export function createSceneMotion(root: HTMLElement, clock: FrameClock, input: SceneInput, returnFrom: CardId | null) {
  const bgContainer = root.querySelector<HTMLElement>('.scene-bg')!
  const world = root.querySelector<HTMLElement>('.world')!
  const orbit = root.querySelector<HTMLElement>('.orbit')!
  const leaves = root.querySelector<HTMLElement>('.fg-leaves')
  const veil = root.querySelector<HTMLElement>('.route-veil')!

  const camera = new Camera()
  const unfold = new Spring(returnFrom ? 1 : 0)
  const cover = new Spring(returnFrom ? 1 : 0)
  const openShade = new Spring(returnFrom ? 1 : 0)
  const focusBlur = new Spring(returnFrom ? 1 : 0)
  const focusTargetX = new Spring(0.5)
  const focusTargetY = new Spring(0.5)
  const pointerX = new Spring(0)
  const pointerY = new Spring(0)
  // Optical card-plane anchor so the focused card zooms in place under the pointer
  // while the background room pans to its corresponding furniture target.
  const cardAnchorX = new Spring(0)
  const cardAnchorY = new Spring(0)

  const cards = cardList.map(({ id }) => ({
    id,
    node: root.querySelector<HTMLElement>('[data-card="' + id + '"]')!,
    progress: new Spring(returnFrom ? 1 : 0),
    painted: NaN,
  }))
  const poses = {} as Record<CardId, SpatialPoint>

  const background = createRoomBackground(bgContainer, input.reduced, () => {
    needsBackgroundPaint = true
    clock.request(tick)
  })

  let previousLayout: StageLayout | null = null
  let previous = 0
  let notified: NavState | null = null
  let disposed = false
  let needsBackgroundPaint = true
  let lastFocusTarget: NormalizedPoint = { x: 0.5, y: 0.5 }

  function applyLayoutMetrics(layout: StageLayout) {
    root.style.setProperty('--cover-x', layout.cover.x + 'px')
    root.style.setProperty('--cover-y', layout.cover.y + 'px')
    root.style.setProperty('--cover-w', layout.cover.width + 'px')
    root.style.setProperty('--cover-h', layout.cover.height + 'px')
    root.style.setProperty('--char-w', layout.characterWidth + 'px')
    root.style.setProperty('--char-h', layout.characterHeight + 'px')
    root.style.setProperty('--char-foot-x', (layout.charFoot.x - layout.center.x) + 'px')
    root.style.setProperty('--char-foot-y', (layout.charFoot.y - layout.center.y) + 'px')
    root.style.setProperty('--hit-x', layout.charCenter.x + 'px')
    root.style.setProperty('--hit-y', layout.charCenter.y + 'px')
    root.style.setProperty('--hit-rx', (layout.hitRx * 2) + 'px')
    root.style.setProperty('--hit-ry', (layout.hitRy * 2) + 'px')
  }

  function placeCards(dt: number) {
    let moving = false
    for (const card of cards) {
      const { id, node, progress } = card
      const path = paths[id]
      progress.target = clamp((unfold.position - path.beat) / (1 - path.beat), 0, 1)
      if (input.reduced) progress.snap(progress.target)
      else if (progress.step(dt, 13, .0015, .76)) moving = true
      const u = progress.position
      if (card.painted === u && previousLayout === input.layout) continue
      card.painted = u
      const offset = input.layout.offsets[id]
      const arc = 4 * u * (1 - u)
      const pose = {
        x: offset.x * (.13 + .87 * u),
        y: offset.y * (.03 + .97 * u) - Math.abs(offset.y) * path.lift * arc,
        z: -92 + (path.depth + 92) * u + arc * 26,
      }
      poses[id] = pose
      const size = .32 + .68 * u
      node.style.transform = 'translate3d(' + pose.x + 'px,' + pose.y + 'px,0px) scale(' + size + ')'
      node.style.opacity = String(clamp(u * 4, 0, 1))
      node.toggleAttribute('data-hittable', u > .56)
    }
    return moving
  }

  function currentParallaxUv(cam: CameraState, staticMode: boolean): Point {
    if (staticMode) return { x: 0, y: 0 }
    // Combine mouse position and camera displacement; clamp strictly to ~1.5% max width offset.
    const maxP = sceneConfig.maxParallax
    const rawX = pointerX.position * (maxP * 0.84) + cam.x * 0.018
    const rawY = pointerY.position * (maxP * 0.56) + cam.y * 0.014
    return {
      x: clamp(rawX, -maxP, maxP),
      y: clamp(rawY, -maxP * 0.72, maxP * 0.72),
    }
  }

  function currentCardTransform(cam: CameraState, staticMode: boolean) {
    if (staticMode) return { zoom: 1, panX: 0, panY: 0, parallaxX: 0, parallaxY: 0 }
    const cardZoom = 1 + (cam.zoom - 1) * 0.34
    const anchorFactor = 1 - 1 / cardZoom
    const panX = cardAnchorX.position * anchorFactor
    const panY = cardAnchorY.position * anchorFactor
    // Near-plane pointer parallax (stronger than rug/character, smaller than foreground leaves).
    const parallaxX = -pointerX.position * sceneConfig.layers.cardsParallaxPx
    const parallaxY = -pointerY.position * sceneConfig.layers.cardsParallaxPx * 0.65
    return { zoom: cardZoom, panX, panY, parallaxX, parallaxY }
  }

  function tick(now: number) {
    if (disposed) return
    const dt = previous ? Math.min(.048, (now - previous) / 1000) : 1 / 60
    previous = now
    const { nav, reduced, layout } = input
    const staticMode = reduced || !background.isWebGL() && bgContainer.dataset.mode === 'static'

    if (previousLayout !== layout) {
      applyLayoutMetrics(layout)
      needsBackgroundPaint = true
    }

    const opening = isOpen(nav)
    const activeSubject = subjectOf(nav)
    const pushing = nav.kind === 'navigating'
    const ready = input.readiness()

    unfold.target = opening ? clamp((ready - .09) * 3.6, 0, 1) : 0
    if (reduced) unfold.snap(unfold.target)
    let moving = unfold.step(dt, opening ? 8.2 : 10.5)

    if (placeCards(dt)) moving = true
    previousLayout = layout

    camera.aim(layout, activeSubject, pushing, staticMode)
    if (camera.step(dt, pushing, staticMode)) moving = true

    const subjectPose = activeSubject && !staticMode ? poses[activeSubject] : null
    cardAnchorX.target = subjectPose ? subjectPose.x : 0
    cardAnchorY.target = subjectPose ? subjectPose.y : 0
    if (staticMode) {
      cardAnchorX.snap(0)
      cardAnchorY.snap(0)
    } else {
      const freq = pushing ? 8.6 : 5.5
      if (cardAnchorX.step(dt, freq, 0.25)) moving = true
      if (cardAnchorY.step(dt, freq, 0.25)) moving = true
    }

    openShade.target = opening ? 1 : 0
    focusBlur.target = activeSubject && !staticMode ? 1 : 0
    if (activeSubject) {
      lastFocusTarget = sceneConfig.focusTargets[activeSubject]
    }
    focusTargetX.target = lastFocusTarget.x
    focusTargetY.target = lastFocusTarget.y

    if (reduced) {
      openShade.snap(openShade.target)
      focusBlur.snap(focusBlur.target)
      focusTargetX.snap(focusTargetX.target)
      focusTargetY.snap(focusTargetY.target)
      pointerX.snap(0)
      pointerY.snap(0)
    } else {
      if (openShade.step(dt, 7.5, 0.003)) moving = true
      if (focusBlur.step(dt, 5.5, 0.003)) moving = true
      if (focusTargetX.step(dt, 6.5, 0.0015)) moving = true
      if (focusTargetY.step(dt, 6.5, 0.0015)) moving = true
      if (pointerX.step(dt, 10.5, 0.0012)) moving = true
      if (pointerY.step(dt, 10.5, 0.0012)) moving = true
    }

    const cam = camera.state
    const parallaxUv = currentParallaxUv(cam, staticMode)
    const camPanPxX = cam.x * layout.cover.width
    const camPanPxY = cam.y * layout.cover.height
    const cardTf = currentCardTransform(cam, staticMode)

    // Write unified camera & layer parallax state as CSS variables on .world
    world.style.setProperty('--cam-x', camPanPxX.toFixed(3) + 'px')
    world.style.setProperty('--cam-y', camPanPxY.toFixed(3) + 'px')
    world.style.setProperty('--cam-zoom', cam.zoom.toFixed(5))
    world.style.setProperty('--card-pan-x', cardTf.panX.toFixed(3) + 'px')
    world.style.setProperty('--card-pan-y', cardTf.panY.toFixed(3) + 'px')
    world.style.setProperty('--card-zoom', cardTf.zoom.toFixed(5))
    world.style.setProperty('--card-px', cardTf.parallaxX.toFixed(3) + 'px')
    world.style.setProperty('--card-py', cardTf.parallaxY.toFixed(3) + 'px')

    // Dashed rug ellipse fades in only when navigation unfolds
    orbit.style.opacity = String(clamp(unfold.position * 0.92, 0, 0.92))

    // Foreground leaves: largest depth coefficient on pointer + camera motion
    if (leaves) {
      if (staticMode) {
        leaves.style.transform = 'translate3d(0px, 0px, 0px) scale(1)'
      } else {
        const lx = -pointerX.position * sceneConfig.layers.leavesParallaxPx - camPanPxX * sceneConfig.layers.leavesCameraFollow
        const ly = -pointerY.position * sceneConfig.layers.leavesParallaxPx * 0.65 - camPanPxY * sceneConfig.layers.leavesCameraFollow
        const lScale = 1 + (cam.zoom - 1) * 0.22
        leaves.style.transform = `translate3d(${lx.toFixed(2)}px, ${ly.toFixed(2)}px, 0px) scale(${lScale.toFixed(4)})`
      }
    }

    if (moving || needsBackgroundPaint) {
      needsBackgroundPaint = false
      background.render({
        viewportWidth: layout.viewport.width,
        viewportHeight: layout.viewport.height,
        cover: layout.cover,
        compact: layout.compact,
        camX: cam.x,
        camY: cam.y,
        camZoom: cam.zoom,
        parallaxX: parallaxUv.x,
        parallaxY: parallaxUv.y,
        openMix: openShade.position,
        focusMix: focusBlur.position,
        focusTarget: { x: focusTargetX.position, y: focusTargetY.position },
      })
    }

    cover.target = pushing ? 1 : 0
    if (reduced) cover.snap(cover.target)
    if (cover.step(dt, pushing ? 7.8 : 10, .004)) moving = true
    veil.style.opacity = String(cover.position ** 2)

    root.dataset.rendering = moving ? 'true' : 'false'

    if (moving || opening && ready < .37) {
      clock.request(tick)
    } else {
      previous = 0
      if (notified !== nav) {
        notified = nav
        input.settled(nav)
      }
    }
  }

  applyLayoutMetrics(input.layout)
  if (returnFrom && !input.reduced) {
    placeCards(0)
    camera.aim(input.layout, returnFrom, true, false)
    camera.snap()
    const subjectPose = poses[returnFrom]
    if (subjectPose) {
      cardAnchorX.snap(subjectPose.x)
      cardAnchorY.snap(subjectPose.y)
    }
    lastFocusTarget = sceneConfig.focusTargets[returnFrom]
    focusTargetX.snap(lastFocusTarget.x)
    focusTargetY.snap(lastFocusTarget.y)
  }
  tick(performance.now())

  return {
    projectCard(id: CardId): Point {
      const pose = poses[id] ?? { x: input.layout.offsets[id].x, y: input.layout.offsets[id].y, z: 0 }
      const staticMode = input.reduced || !background.isWebGL() && bgContainer.dataset.mode === 'static'
      const tf = currentCardTransform(camera.state, staticMode)
      return {
        x: input.layout.center.x + (pose.x - tf.panX) * tf.zoom + tf.parallaxX,
        y: input.layout.center.y + (pose.y - tf.panY) * tf.zoom + tf.parallaxY,
      }
    },
    actorCenter(): Point {
      const staticMode = input.reduced || !background.isWebGL() && bgContainer.dataset.mode === 'static'
      const parallaxUv = currentParallaxUv(camera.state, staticMode)
      const foot = camera.projectRoomPoint(sceneConfig.charAnchor, input.layout, parallaxUv, 0)
      return {
        x: foot.x,
        y: foot.y - input.layout.characterHeight * (sceneConfig.charFootInFrame - 0.5) * camera.zoom,
      }
    },
    actorFoot(): Point {
      const staticMode = input.reduced || !background.isWebGL() && bgContainer.dataset.mode === 'static'
      const parallaxUv = currentParallaxUv(camera.state, staticMode)
      return camera.projectRoomPoint(sceneConfig.charAnchor, input.layout, parallaxUv, 0)
    },
    cameraState: (): CameraState => camera.state,
    setPointer(point: Point | null) {
      if (input.reduced) return
      const nx = point ? clamp((point.x / Math.max(1, input.layout.viewport.width) - 0.5) * 2, -1, 1) : 0
      const ny = point ? clamp((point.y / Math.max(1, input.layout.viewport.height) - 0.5) * 2, -1, 1) : 0
      if (Math.abs(nx - pointerX.target) > 0.0005 || Math.abs(ny - pointerY.target) > 0.0005) {
        pointerX.target = nx
        pointerY.target = ny
        clock.request(tick)
      }
    },
    update(next: SceneInput) {
      input = next
      needsBackgroundPaint = true
      clock.request(tick)
    },
    dispose() {
      disposed = true
      clock.cancel(tick)
      background.dispose()
    },
  }
}

export type SceneMotion = ReturnType<typeof createSceneMotion>
