import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { CardId } from '../../config/cards'
import { sceneAsset, sceneConfig } from '../../config/scene'
import type { NavState } from '../../state/homeMachine'
import type { FrameClock } from './clock'
import type { StageLayout } from './geometry'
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
  roomChildren: ReactNode
  cardChildren: ReactNode
  hitLayer: ReactNode
}

export function World(props: Props) {
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const [leavesMissing, setLeavesMissing] = useState(false)
  const [leavesReady, setLeavesReady] = useState(false)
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
      <div className="scene-bg" aria-hidden="true">
        <img className="scene-bg__placeholder" src={sceneConfig.thumbDataUrl} alt="" draggable={false} />
        <img className="scene-bg__static" alt="" draggable={false} />
        <canvas className="scene-bg__canvas" />
        <div className="scene-bg__shade" />
      </div>
      {props.hitLayer}
      <div className="world">
        <div className="room-stage">
          {props.roomChildren}
        </div>
        <div className="cards-stage">
          {props.cardChildren}
        </div>
      </div>
      {!leavesMissing && (
        <div className="fg-leaves" data-ready={leavesReady || undefined} aria-hidden="true">
          <img
            src={sceneAsset(sceneConfig.assets.leaves)}
            alt=""
            draggable={false}
            onLoad={() => setLeavesReady(true)}
            onError={() => {
              console.warn('[scene] 前景叶子素材缺失 (public/scene/fg_leaves.png)，已隐藏前景叶子层。')
              setLeavesMissing(true)
            }}
          />
        </div>
      )}
      <div className="route-veil" aria-hidden="true" />
    </div>
  )
}
