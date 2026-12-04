import { cardList, type CardId } from '../../config/cards'
import { isOpen, subjectOf, type NavState } from '../../state/homeMachine'
import { Camera, clamp, lens, Spring, type SpatialPoint } from './camera'
import type { FrameClock } from './clock'
import type { StageLayout } from './geometry'

interface SceneInput {
  layout: StageLayout
  nav: NavState
  reduced: boolean
  readiness: () => number
  settled: (nav: NavState) => void
}

// Each card travels the same curve in either direction. Height, depth and
// departure beat are authored per entrance. Camera pose never alters the curve.
const paths = {
  projects:   { beat: 0,    lift: .34, depth: -26 },
  experience: { beat: .16,  lift: .22, depth: -42 },
  notes:      { beat: .24,  lift: .50, depth: 24 },
  resume:     { beat: .085, lift: .38, depth: 38 },
}

export function createSceneMotion(root: HTMLElement, clock: FrameClock, input: SceneInput, returnFrom: CardId | null) {
  const world = root.querySelector<HTMLElement>('.world')!
  const orbit = root.querySelector<HTMLElement>('.orbit__line')!
  const veil = root.querySelector<HTMLElement>('.route-veil')!
  const camera = new Camera()
  const unfold = new Spring(returnFrom ? 1 : 0)
  const cover = new Spring(returnFrom ? 1 : 0)
  const cards = cardList.map(({ id }) => ({
    id, node: root.querySelector<HTMLElement>('[data-card="' + id + '"]')!,
    progress: new Spring(returnFrom ? 1 : 0),
    painted: NaN,
  }))
  const poses = {} as Record<CardId, SpatialPoint>
  let previousLayout: StageLayout | null = null
  let previous = 0
  let notified: NavState | null = null
  let disposed = false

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
      const transform = 'translate3d(' + pose.x + 'px,' + pose.y + 'px,' + pose.z + 'px) scale(' + size + ')'
      node.style.transform = transform
      node.style.opacity = String(clamp(u * 4, 0, 1))
      node.toggleAttribute('data-hittable', u > .56)
    }
    previousLayout = input.layout
    return moving
  }

  function tick(now: number) {
    if (disposed) return
    const dt = previous ? Math.min(.048, (now - previous) / 1000) : 1 / 60
    previous = now
    const { nav, reduced, layout } = input
    const opening = isOpen(nav)
    // The first papers emerge as the recorded wake gesture lifts the eyelids.
    const ready = input.readiness()
    unfold.target = opening ? clamp((ready - .09) * 3.6, 0, 1) : 0
    if (reduced) unfold.snap(unfold.target)
    let moving = unfold.step(dt, opening ? 8.2 : 10.5)
    if (placeCards(dt)) moving = true
    const pushing = nav.kind === 'navigating'
    camera.aim(layout, poses, subjectOf(nav), pushing, reduced)
    if (camera.step(dt, pushing, reduced)) moving = true
    world.style.transform = 'translate3d(' + -camera.x.position + 'px,' + -camera.y.position + 'px,' + camera.z + 'px)'
    orbit.style.opacity = String(.27 + unfold.position * .64)
    cover.target = pushing ? 1 : 0
    if (reduced) cover.snap(cover.target)
    if (cover.step(dt, pushing ? 7.8 : 10, .004)) moving = true
    veil.style.opacity = String(cover.position ** 2)
    if (moving || opening && ready < .37) clock.request(tick)
    else {
      previous = 0
      if (notified !== nav) {
        notified = nav
        input.settled(nav)
      }
    }
  }

  root.style.perspective = lens + 'px'
  if (returnFrom && !input.reduced) {
    placeCards(0)
    camera.aim(input.layout, poses, returnFrom, true, false)
    camera.snap()
  }
  tick(performance.now())
  return {
    projectCard: (id: CardId) => camera.project(poses[id], input.layout.center),
    actorCenter: () => camera.project({ x: 0, y: 0, z: 0 }, input.layout.center),
    update(next: SceneInput) { input = next; clock.request(tick) },
    dispose() { disposed = true; clock.cancel(tick) },
  }
}
export type SceneMotion = ReturnType<typeof createSceneMotion>
