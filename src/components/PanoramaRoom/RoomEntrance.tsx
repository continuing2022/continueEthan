import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { lightingThemes, type TimePeriod } from '../../config/roomZones'
import { identity } from '../../config/site'
import type { createIntroParticles } from './introParticles'
import './roomEntrance.css'

const visitKey = 'continue-room-particles-v1'
const duration = 6000
// Keep the model floating until the first panorama frame can fill its window.
const holdAt = 4220
let enteredInThisPage = false

export function isFirstRoomVisit() {
  if (enteredInThisPage) return false
  try {
    return sessionStorage.getItem(visitKey) === null
  } catch {
    return true
  }
}

export function RoomEntrance({ period, ready, animate, onDone }: {
  period: TimePeriod
  ready: boolean
  animate: boolean
  onDone: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const entryRef = useRef<HTMLDivElement>(null)
  const theme = lightingThemes[period]
  const playback = useRef({ ready, theme })
  const [failed, setFailed] = useState(false)
  const animated = animate && !failed

  useLayoutEffect(() => { playback.current = { ready, theme } }, [ready, theme])
  useEffect(() => {
    enteredInThisPage = true
    try {
      sessionStorage.setItem(visitKey, '1')
    } catch {
      // A blocked store still permits once-per-page navigation.
    }
  }, [])

  useEffect(() => {
    if (!animated && ready) onDone()
  }, [animated, ready, onDone])

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [onDone])

  useEffect(() => {
    if (!animated) return
    const canvas = canvasRef.current
    const entry = entryRef.current
    if (!canvas || !entry) return

    let active = true
    let frame = 0
    let particles: ReturnType<typeof createIntroParticles> | undefined
    let elapsed = 0, time = 0, previous: number | undefined
    let lag = 0
    function unavailable() { if (active) setFailed(true) }
    function resetClock() { previous = undefined }
    canvas.addEventListener('webglcontextlost', unavailable)
    document.addEventListener('visibilitychange', resetClock)

    const tick = (now: number) => {
      if (!active || !particles) return
      // On a cold GPU the first few frames can stall. Recover the lost time
      // gradually rather than dropping the title or stretching the whole intro.
      const delta = Math.max(0, now - (previous ?? now))
      previous = now
      const dt = Math.min(delta + lag, delta * 1.22, 100)
      lag = Math.min(1000, lag + delta - dt)
      time += dt
      const { ready, theme } = playback.current
      elapsed = Math.min(elapsed + dt, ready ? duration : holdAt)
      const open = particles.draw(elapsed / 1000, time / 1000, theme)
      entry.style.setProperty('--sky-opacity', String(1 - open))
      const title = Math.min(1, (elapsed - 850) / 460, (2350 - elapsed) / 320)
      entry.style.setProperty('--title-opacity', String(Math.max(0, title)))
      entry.style.setProperty('--played', String(elapsed / duration))
      if (elapsed === duration) onDone()
      else frame = requestAnimationFrame(tick)
    }

    void import('./introParticles').then(({ createIntroParticles }) => {
      if (!active) return
      particles = createIntroParticles(canvas, identity.name)
      frame = requestAnimationFrame(tick)
    }).catch(unavailable)
    return () => {
      active = false
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', unavailable)
      document.removeEventListener('visibilitychange', resetClock)
      particles?.dispose()
    }
  }, [animated, onDone])

  return (
    <div
      className="room-entry"
      ref={entryRef}
      data-period={period}
      style={{ '--entry-sky': theme.skyColor } as CSSProperties}
    >
      <span className="room-entry__status" role="status">正在进入房间</span>
      {animated ? (
        <>
          <canvas className="room-entry__particles" ref={canvasRef} aria-hidden="true" />
          <span className="room-entry__caption" aria-hidden="true">Ethan’s Room</span>
          <button className="room-entry__skip" type="button" onClick={onDone} aria-label="跳过入场动画">
            跳过
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" aria-hidden="true">
              <circle cx="14" cy="14" r="12" opacity=".24" />
              <circle cx="14" cy="14" r="12" pathLength="1" strokeDasharray="1" strokeDashoffset="calc(1 - var(--played, 0))" transform="rotate(-90 14 14)" />
              <path d="m11 10 5 4-5 4m7-8v8" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      ) : <span className="room-entry__word" aria-hidden="true">{identity.name}</span>}
    </div>
  )
}
