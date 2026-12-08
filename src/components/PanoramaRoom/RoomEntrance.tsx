import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { lightingThemes, type TimePeriod } from '../../config/roomZones'
import { identity } from '../../config/site'
import type { createIntroParticles } from './introParticles'
import './roomEntrance.css'

const visitKey = 'continue-room-particles-v1'
const duration = 7000
// The miniature is fully assembled at this point. Hold it until the room can take over.
const holdAt = duration * .83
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
  const barRef = useRef<HTMLDivElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)
  const theme = lightingThemes[period]
  const playback = useRef({ ready, theme })
  const [failed, setFailed] = useState(false)
  const [leaving, setLeaving] = useState(false)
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
    if (!animated || leaving) return
    const canvas = canvasRef.current
    const bar = barRef.current
    const veil = veilRef.current
    if (!canvas || !bar || !veil) return

    let active = true
    let frame = 0
    let particles: ReturnType<typeof createIntroParticles> | undefined
    let elapsed = 0, time = 0, previous: number | undefined
    function unavailable() { if (active) setFailed(true) }
    canvas.addEventListener('webglcontextlost', unavailable)

    const tick = (now: number) => {
      if (!active || !particles) return
      const dt = Math.min(now - (previous ?? now), 100)
      previous = now
      time += dt
      const { ready, theme } = playback.current
      elapsed = Math.min(elapsed + dt, ready ? duration : holdAt)
      const t = elapsed / duration
      const eased = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3
      const progress = t * .55 + eased * .45
      veil.style.opacity = String(particles.draw(progress, time / 1000, theme))
      bar.style.transform = `scaleX(${progress})`
      if (elapsed === duration) setLeaving(true)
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
      particles?.dispose()
    }
  }, [animated, leaving])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(onDone, 900)
    return () => window.clearTimeout(timer)
  }, [leaving, onDone])

  return (
    <div
      className="room-entry"
      role="status"
      aria-label="正在进入房间"
      data-period={period}
      data-reveal={leaving || undefined}
      style={{
        '--entry-sky': theme.skyColor,
        '--entry-sun': theme.sunColor,
        '--entry-ray': theme.rayColor,
        '--entry-dust': theme.dustColor,
      } as CSSProperties}
    >
      {animated
        ? <canvas className="room-entry__particles" ref={canvasRef} aria-hidden="true" />
        : <span className="room-entry__word" aria-hidden="true">{identity.name}</span>}
      <div className="room-entry__veil" ref={veilRef} aria-hidden="true" />
      <span className="room-entry__brand">{identity.name}</span>
      <div className="room-entry__bar" ref={barRef} aria-hidden="true" />
    </div>
  )
}
