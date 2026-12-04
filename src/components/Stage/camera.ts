import { cardList, type CardId } from '../../config/cards'
import { motion } from '../../config/motion'
import type { Point, StageLayout } from './geometry'

export const lens = 1000
export interface SpatialPoint extends Point { z: number }
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// Closed-form damped spring. Retargeting preserves position and velocity,
// including at low frame rates and halfway through a reversal.
export class Spring {
  velocity = 0
  target: number
  constructor(public position = 0) { this.target = position }

  snap(value: number) {
    this.position = this.target = value
    this.velocity = 0
  }

  step(dt: number, frequency: number, epsilon = 0.001, damping = 1) {
    const offset = this.position - this.target
    const decay = Math.exp(-frequency * damping * dt)
    if (damping === 1) {
      const impulse = this.velocity + frequency * offset
      this.position = this.target + (offset + impulse * dt) * decay
      this.velocity = (this.velocity - frequency * impulse * dt) * decay
    } else {
      const omega = frequency * Math.sqrt(1 - damping * damping)
      const cosine = Math.cos(omega * dt)
      const sine = Math.sin(omega * dt)
      const b = (this.velocity + damping * frequency * offset) / omega
      const wave = offset * cosine + b * sine
      this.position = this.target + decay * wave
      this.velocity = decay * (omega * (b * cosine - offset * sine) - damping * frequency * wave)
    }
    if (Math.abs(this.position - this.target) < epsilon && Math.abs(this.velocity) < epsilon * frequency) {
      this.snap(this.target)
      return false
    }
    return true
  }
}

export class Camera {
  x = new Spring()
  y = new Spring()
  private depth = new Spring()
  get z() { return this.depth.position }

  aim(layout: StageLayout, poses: Record<CardId, SpatialPoint>, card: CardId | null, push: boolean, reduced: boolean) {
    const { focusZoom, compactZoom, pushZoom } = motion.camera
    const zoom = reduced || !card ? 1 : push ? pushZoom : layout.compact ? compactZoom : focusZoom
    const targetZ = lens * (1 - 1 / zoom)
    this.depth.target = targetZ
    const subject = card && !reduced ? poses[card] : null
    // Anchor optical zoom at the card's 3D pose so its projected center stays
    // under the pointer while the surrounding scene shifts in perspective.
    const anchor = subject ? targetZ / (lens - subject.z) : 0
    for (const axis of ['x', 'y'] as const) {
      let target = subject ? subject[axis] * (push ? 0.98 : anchor) : 0
      if (subject && !push) {
        // Keep all four entrances reachable by bounding the camera itself.
        const radius = (axis === 'x' ? layout.cardWidth : layout.cardHeight) / 2
        let low = -Infinity
        let high = Infinity
        for (const { id } of cardList) {
          const extent = (layout.center[axis] - 6) * (1 / zoom - poses[id].z / lens) - radius
          low = Math.max(low, poses[id][axis] - extent)
          high = Math.min(high, poses[id][axis] + extent)
        }
        target = low <= high ? clamp(target, low, high) : (low + high) / 2
      }
      this[axis].target = target
    }
  }

  snap() {
    for (const spring of [this.x, this.y, this.depth]) spring.snap(spring.target)
  }

  step(dt: number, push: boolean, reduced: boolean) {
    if (reduced) {
      this.snap()
      return false
    }
    const frequency = push ? motion.camera.pushFrequency : motion.camera.focusFrequency
    const epsilon = push ? .09 : .35
    let moving = false
    for (const spring of [this.x, this.y, this.depth]) {
      if (spring.step(dt, frequency, epsilon)) moving = true
    }
    return moving
  }

  project(p: SpatialPoint, center: Point): Point {
    const scale = lens / (lens - this.z - p.z)
    return { x: center.x + (p.x - this.x.position) * scale, y: center.y + (p.y - this.y.position) * scale }
  }
}
