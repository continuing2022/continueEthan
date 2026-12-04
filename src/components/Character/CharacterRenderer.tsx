import { useEffect, useRef, type RefObject } from 'react'
import type { LifeState } from '../../state/homeMachine'
import type { FrameClock } from '../Stage/clock'
import { characterAsset } from './assets'
import { createCharacterController, type CharacterController } from './controller'

interface Props {
  life: LifeState
  reduced: boolean
  clock: FrameClock
  controller: RefObject<CharacterController | null>
  onFinished: (life: 'waking' | 'dozing') => void
  onPosterLoad: (poster: HTMLImageElement) => void
}

export function CharacterRenderer({ life, reduced, clock, controller, onFinished, onPosterLoad }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const renderer = createCharacterController(canvas.current, clock, reduced, onFinished)
    controller.current = renderer
    return () => { renderer.dispose(); controller.current = null }
  }, [clock, controller, reduced, onFinished])

  useEffect(() => { controller.current?.setLifeState(life) }, [controller, life, reduced])

  return (
    <figure className="character" aria-label="盘腿托腮的蓝色卫衣少年">
      <img className="character__poster" src={characterAsset('poster.png')} alt="" draggable={false}
        onLoad={(e) => onPosterLoad(e.currentTarget)} />
      <canvas ref={canvas} className="character__canvas" aria-hidden="true" />
      <div className="sleep-letters" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>
    </figure>
  )
}
