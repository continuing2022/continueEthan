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
      <svg className="character__defs" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="character-room-light" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
            <feFlood floodColor="#ffbf78" floodOpacity="0.10" result="warmFlood" />
            <feComposite in="warmFlood" in2="SourceAlpha" operator="in" result="warmAmbient" />
            <feBlend in="warmAmbient" in2="SourceGraphic" mode="soft-light" result="litBase" />
            <feOffset in="SourceAlpha" dx="-3" dy="1" result="shiftedAlpha" />
            <feComposite in="SourceAlpha" in2="shiftedAlpha" operator="out" result="rimRaw" />
            <feGaussianBlur in="rimRaw" stdDeviation="1.1" result="rimSoft" />
            <feComposite in="rimSoft" in2="SourceAlpha" operator="in" result="rimClipped" />
            <feFlood floodColor="#ffe2a6" floodOpacity="0.64" result="rimFlood" />
            <feComposite in="rimFlood" in2="rimClipped" operator="in" result="rimLight" />
            <feBlend in="rimLight" in2="litBase" mode="screen" />
          </filter>
        </defs>
      </svg>
      <div className="character__shadow" aria-hidden="true" />
      <div className="character__visual">
        <img className="character__poster" src={characterAsset('poster.png')} alt="" draggable={false}
          onLoad={(e) => onPosterLoad(e.currentTarget)} />
        <canvas ref={canvas} className="character__canvas" aria-hidden="true" />
      </div>
      <div className="sleep-letters" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>
    </figure>
  )
}
