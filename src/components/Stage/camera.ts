import type { CardId } from '../../config/cards'
import { motion } from '../../config/motion'
import { sceneConfig } from '../../config/scene'
import type { Point, StageLayout } from './geometry'

export interface SpatialPoint extends Point { z: number }
export interface CameraState {
  x: number
  y: number
  zoom: number
}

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

// Unified scene camera: camera = { x, y, zoom }, driven by one shared spring frequency.
// x and y are normalized room pan offsets from (0.5, 0.5); zoom is the optical magnification.
export class Camera {
  private panX = new Spring(0)
  private panY = new Spring(0)
  private zoomSpring = new Spring(1)

  get x() { return this.panX.position }
  get y() { return this.panY.position }
  get zoom() { return this.zoomSpring.position }

  get state(): CameraState {
    return { x: this.panX.position, y: this.panY.position, zoom: this.zoomSpring.position }
  }

  get speed(): number {
    return Math.hypot(this.panX.velocity, this.panY.velocity, this.zoomSpring.velocity)
  }

  aim(layout: StageLayout, card: CardId | null, push: boolean, reduced: boolean) {
    if (reduced || !card) {
      this.panX.target = 0
      this.panY.target = 0
      this.zoomSpring.target = 1
      return
    }

    const { focusZoom, compactZoom, pushZoom } = motion.camera
    const targetZoom = push ? pushZoom : layout.compact ? compactZoom : focusZoom
    this.zoomSpring.target = targetZoom

    const target = sceneConfig.focusTargets[card]
    // Clamp normalized pan so the 8% overscan + zoom never exposes any image border even under max parallax.
    const safeMargin = sceneConfig.maxParallax + 0.005
    const maxPanX = Math.max(0, 0.5 - safeMargin - layout.viewport.width / (2 * layout.cover.width * targetZoom))
    const maxPanY = Math.max(0, 0.5 - safeMargin - layout.viewport.height / (2 * layout.cover.height * targetZoom))

    this.panX.target = clamp(target.x - 0.5, -maxPanX, maxPanX)
    this.panY.target = clamp(target.y - 0.5, -maxPanY, maxPanY)
  }

  snap() {
    for (const spring of [this.panX, this.panY, this.zoomSpring]) {
      spring.snap(spring.target)
    }
  }

  step(dt: number, push: boolean, reduced: boolean) {
    if (reduced) {
      this.snap()
      return false
    }
    const frequency = push ? motion.camera.pushFrequency : motion.camera.focusFrequency
    const epsilon = push ? 0.0012 : 0.0022
    let moving = false
    if (this.panX.step(dt, frequency, epsilon)) moving = true
    if (this.panY.step(dt, frequency, epsilon)) moving = true
    if (this.zoomSpring.step(dt, frequency, epsilon)) moving = true
    return moving
  }

  // Exact screen projection of any normalized room coordinate (matching the WebGL shader 1:1).
  projectRoomPoint(norm: Point, layout: StageLayout, parallaxUv: Point = { x: 0, y: 0 }, depthDelta = 0): Point {
    const dx = (norm.x - 0.5 - this.x - parallaxUv.x * depthDelta) * layout.cover.width
    const dy = (norm.y - 0.5 - this.y - parallaxUv.y * depthDelta) * layout.cover.height
    return {
      x: layout.center.x + dx * this.zoom,
      y: layout.center.y + dy * this.zoom,
    }
  }
}
