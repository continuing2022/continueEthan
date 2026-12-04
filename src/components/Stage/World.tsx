import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import type { CardId } from '../../config/cards'
import type { NavState } from '../../state/homeMachine'
import type { StageLayout } from './geometry'
import type { FrameClock } from './clock'
import { createSceneMotion, type SceneMotion } from './sceneMotion'

interface Props {
  layout: StageLayout
  nav: NavState
  reduced: boolean
  clock: FrameClock
  returnFrom: CardId | null
  controls: RefObject<SceneMotion | null>
  readiness: () => number
  settled: (nav: NavState) => void
  children: ReactNode
}

export function World(props: Props) {
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const { controls, clock, returnFrom } = props
  useLayoutEffect(() => {
    latest.current = props
    controls.current?.update(props)
  }, [props, controls])
  useLayoutEffect(() => {
    controls.current = createSceneMotion(root.current!, clock, latest.current, returnFrom)
    return () => { controls.current?.dispose(); controls.current = null }
  }, [controls, clock, returnFrom])
  return (
    <div ref={root} className="scene">
      <div className="world">
        <div className="backdrop" aria-hidden="true" />
        {props.children}
      </div>
      <div className="route-veil" aria-hidden="true" />
    </div>
  )
}
