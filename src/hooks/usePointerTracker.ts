import { useEffect, useRef } from 'react'
import { directions, type Direction } from '../components/Character/assets'
import type { FrameClock } from '../components/Stage/clock'
import type { Point } from '../components/Stage/geometry'
import { motion } from '../config/motion'

interface Options {
  clock: FrameClock
  center(): Point
  onInput(point: Point | null, direction: Direction | null, intensity: number, speed: number, travel: number): void
  onQuiet(): void
  onRest(): void
}

export function usePointerTracker(options: Options) {
  const latest = useRef(options)
  latest.current = options
  const { clock } = options
  useEffect(() => {
    let point: Point | null = null
    let previous: Point | null = null
    let last = 0
    let speed = 0
    let travel = 0
    let angleIndex = 0
    let quiet = 0
    let rest = 0
    function sample(now: number) {
      const config = motion.pointer
      const { center, onInput } = latest.current
      const origin = center()
      const dx = point ? point.x - origin.x : 0
      const dy = point ? point.y - origin.y : 0
      const distance = Math.hypot(dx, dy)
      const delta = point && previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : 0
      const dt = Math.max(8, now - last)
      speed += (delta / dt - speed) * (1 - Math.exp(-dt / 65))
      travel += delta
      last = now
      previous = point
      const angle = Math.atan2(dy, dx)
      const deviation = angle - angleIndex * Math.PI / 4
      if (Math.abs(Math.atan2(Math.sin(deviation), Math.cos(deviation))) > Math.PI / 8 + .1)
        angleIndex = (Math.round(angle / (Math.PI / 4)) + 8) % 8
      const strength = point && distance > 10 ? Math.max(0, 1 - distance / (Math.min(innerWidth, innerHeight) * .95)) : 0
      onInput(point, directions[angleIndex], strength, speed, travel)
      if (travel >= config.wakeDistance || !point) travel = 0
      clearTimeout(quiet)
      clearTimeout(rest)
      quiet = window.setTimeout(() => latest.current.onQuiet(), config.gazeRestMs)
      rest = window.setTimeout(() => latest.current.onRest(), config.dozeMs)
    }
    function move(e: PointerEvent) {
      if (e.pointerType === 'touch' || point?.x === e.clientX && point.y === e.clientY) return
      point = { x: e.clientX, y: e.clientY }
      clock.request(sample)
    }
    function leave() { point = null; clock.request(sample) }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
      clearTimeout(quiet); clearTimeout(rest); clock.cancel(sample)
    }
  }, [clock])
}
