import { useCallback, useEffect, useReducer, useRef, useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CharacterRenderer } from '../components/Character/CharacterRenderer'
import type { CharacterController } from '../components/Character/controller'
import { isOnCharacter, readSilhouette } from '../components/Character/silhouette'
import { NavCards } from '../components/NavCards/NavCards'
import { Orbit } from '../components/Stage/Orbit'
import { FrameClock } from '../components/Stage/clock'
import { distanceToSegment, outside, type Point, type Region } from '../components/Stage/geometry'
import type { SceneMotion } from '../components/Stage/sceneMotion'
import { World } from '../components/Stage/World'
import { SiteBrand } from '../components/Theme/Theme'
import { cardList, type CardId } from '../config/cards'
import { motion } from '../config/motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { usePointerTracker } from '../hooks/usePointerTracker'
import { useStageLayout } from '../hooks/useStageLayout'
import { createHomeState, homeMachine, isOpen, subjectOf, type InputSource, type NavState } from '../state/homeMachine'

export function Home({ returnFrom = null }: { returnFrom?: CardId | null }) {
  const [entry] = useState(returnFrom)
  const [clock] = useState(() => new FrameClock())
  const [{ life, nav, hover, hold }, dispatch] = useReducer(homeMachine, entry, createHomeState)
  const navigate = useNavigate()
  const controller = useRef<CharacterController>(null)
  const scene = useRef<SceneMotion>(null)
  const silhouette = useRef<ImageData | null>(null)
  const actor = useRef<HTMLButtonElement>(null)
  const skipFocus = useRef(false)
  const pointerType = useRef('')
  function sourceOf(event: MouseEvent): InputSource {
    const device = (event.nativeEvent as PointerEvent).pointerType
    if (device === 'touch') return 'touch'
    if (event.detail === 0) return 'keyboard'
    // WebKit may label the compatibility click as a mouse event after a
    // touch pointerdown. The physical press owns this activation.
    return (pointerType.current || device) === 'touch' ? 'touch' : 'hover'
  }

  const pointer = useRef<Point | null>(null)
  const layout = useStageLayout()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const opened = isOpen(nav)
  const focused = subjectOf(nav)
  const activeCard = hover.card ?? focused

  function visibleCard(point: Point) {
    const link = document.elementFromPoint(point.x, point.y)?.closest('.nav-card')
    return link?.parentElement?.dataset.card as CardId | undefined
  }

  function regionAt(point: Point | null): Region {
    if (!point || !scene.current) return outside
    const center = scene.current.actorCenter()
    if (nav.kind === 'collapsing') {
      const hit = visibleCard(point)
      if (hit) return { inside: true, card: hit }
    }
    if (!opened) {
      const inside = isOnCharacter({ ...layout, center }, point, silhouette.current) ||
        !silhouette.current && Math.hypot(point.x - center.x, point.y - center.y) < layout.characterWidth * .35
      return { inside, card: null }
    }
    const hit = visibleCard(point)
    if (hit) return { inside: true, card: hit }
    const inside = Math.hypot(point.x - center.x, point.y - center.y) < layout.characterRadius ||
      cardList.some(({ id }) => {
        const resting = layout.offsets[id]
        return distanceToSegment(point, center, scene.current!.projectCard(id)) <= layout.bridge ||
          distanceToSegment(point, center, { x: layout.center.x + resting.x, y: layout.center.y + resting.y }) <= layout.bridge
      })
    return { inside, card: null }
  }

  function sampleRegion(point: Point | null, travel: number) {
    const region = regionAt(point)
    if (region.inside !== hover.inside || region.card !== hover.card) {
      if (hold && point && travel >= 3) dispatch({ type: 'release' })
      dispatch({ type: 'hover', region })
    } else if (travel >= motion.pointer.wakeDistance && (life === 'asleep' || life === 'dozing')) {
      dispatch({ type: 'activity' })
    }
  }

  // A resize can deliver a physical pointer sample before React has committed
  // the new stage metrics. Resolve that same point once in the new coordinate
  // system. Camera-only movement never generates synthetic hover events.
  useEffect(() => {
    if (pointer.current) sampleRegion(pointer.current, 0)
  }, [layout])

  usePointerTracker({
    clock, center: () => scene.current?.actorCenter() ?? layout.center,
    onInput(point, direction, intensity, speed, travel) {
      pointer.current = point
      controller.current?.setLookTarget(direction, intensity, speed)
      sampleRegion(point, travel)
    },
    onQuiet: () => controller.current?.setLookTarget(null, 0, 0),
    onRest: () => dispatch({ type: 'rest' }),
  })

  useEffect(() => {
    controller.current?.lookAtCard(activeCard ?? (nav.kind === 'expanding' ? 'projects' : null))
  }, [activeCard, nav.kind, reduced])

  useEffect(() => {
    if (hold || !hover.card) return
    const card = hover.card
    const timer = window.setTimeout(() => {
      if (pointer.current && visibleCard(pointer.current) !== card) {
        sampleRegion(pointer.current, 0)
        return
      }
      dispatch({ type: 'focus', card, source: 'hover' })
    }, motion.pointer.focusDelayMs)
    return () => clearTimeout(timer)
  }, [hover.card, hold])

  useEffect(() => {
    if (hold || nav.kind === 'navigating' || !opened) return
    const blur = !hover.card && focused
      ? window.setTimeout(() => dispatch({ type: 'leaveFocus' }), 150) : undefined
    const close = !hover.inside
      ? window.setTimeout(() => dispatch({ type: 'leaveScene' }), 530) : undefined
    return () => { clearTimeout(blur); clearTimeout(close) }
  }, [hold, focused, hover, opened, nav.kind])

  useEffect(() => {
    if (nav.kind !== 'idle' || life !== 'awake') return
    const timer = window.setTimeout(() => dispatch({ type: 'rest' }), motion.pointer.dozeMs)
    return () => clearTimeout(timer)
  }, [nav.kind, life])

  function close() {
    dispatch({ type: 'close' })
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && opened) {
        close()
        if (document.activeElement?.closest('.nav-cards')) {
          skipFocus.current = true
          actor.current?.focus({ preventScroll: true })
        }
      } else if (event.key !== 'Escape') dispatch({ type: 'activity' })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [opened])

  function settled(finished: NavState) {
    if (finished.kind === 'navigating') {
      void navigate('/' + finished.card, { state: { fromHome: true } })
    } else {
      dispatch({ type: 'settled', nav: finished })
      // A user can reach an entrance before its paper has finished unfolding.
      if (finished.kind === 'expanding' && pointer.current && !hold) {
        sampleRegion(pointer.current, 0)
      }
    }
  }

  const onFinished = useCallback((stage: 'waking' | 'dozing') => dispatch({ type: 'lifeFinished', life: stage }), [])
  const onPosterLoad = useCallback((img: HTMLImageElement) => { silhouette.current = readSilhouette(img) }, [])

  function select(card: CardId, event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    dispatch({ type: 'activate', card, source: sourceOf(event) })
  }

  return (
    <main className="home" data-life={life} data-nav={nav.kind} data-focused={focused ?? undefined}
      data-hover-card={hover.card ?? undefined}
      onPointerDownCapture={(e) => { pointerType.current = e.pointerType }}
      onTouchStartCapture={() => { pointerType.current = 'touch' }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a,button') || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
        if (sourceOf(e) === 'touch') close()
      }}>
      <header className="masthead"><SiteBrand home /></header>
      <World layout={layout} nav={nav} reduced={reduced} clock={clock} returnFrom={entry} controls={scene}
        readiness={() => controller.current?.readiness() ?? (life === 'awake' ? 1 : 0)} settled={settled}>
        <Orbit />
        <div className="character-layer">
          <CharacterRenderer life={life} reduced={reduced} clock={clock} controller={controller}
            onFinished={onFinished} onPosterLoad={onPosterLoad} />
          <button ref={actor} type="button" className="character-hit" aria-label="叫醒角色并展开导航"
            aria-expanded={opened} aria-controls="scene-navigation"
            onFocus={(e) => {
              if (skipFocus.current) { skipFocus.current = false; return }
              if (e.currentTarget.matches(':focus-visible')) dispatch({ type: 'reveal', source: 'keyboard' })
            }}
            onBlur={(e) => { if (!e.relatedTarget?.closest('.nav-cards')) dispatch({ type: 'release' }) }}
            onClick={(e) => dispatch({ type: 'reveal', source: sourceOf(e) })} />
        </div>
        <NavCards nav={nav} hovered={hover.card} onSelect={select} onFocus={(card) => dispatch({ type: 'focus', card, source: 'keyboard' })}
          onBlur={() => dispatch({ type: 'release' })} />
      </World>
    </main>
  )
}
