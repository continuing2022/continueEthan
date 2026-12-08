import type { CardId } from '../../config/cards'
import { roomZones } from '../../config/roomZones'

const radiansPerDegree = Math.PI / 180
const degreesPerRadian = 180 / Math.PI

export interface PanoramaLayout {
  startYaw: number
  verticalSpan: number
  maxPitch: number
  wrapFeather?: number
}

export const roomPanoramaLayout: PanoramaLayout = {
  startYaw: 0,
  verticalSpan: 120,
  maxPitch: 24,
}

export function roomFieldOfView(aspect: number, layout: PanoramaLayout = roomPanoramaLayout) {
  const safeAngle = Math.min(60, layout.verticalSpan / 2 - layout.maxPitch - 1)
  const portrait = aspect < 0.7
  const maxHalfHeight = portrait ? 1.24 : Math.min(0.72, Math.tan(safeAngle * radiansPerDegree))
  const halfHeight = Math.min(
    maxHalfHeight,
    1.45 / Math.max(0.45, aspect),
    Math.max(0.62, 0.49 / Math.max(0.4, aspect)),
  )
  return { halfWidth: halfHeight * aspect, halfHeight }
}

export function roomVerticalFovDeg(aspect: number, layout: PanoramaLayout = roomPanoramaLayout) {
  const { halfHeight } = roomFieldOfView(aspect, layout)
  return 2 * Math.atan(halfHeight) * degreesPerRadian
}

export function clampPitch(degrees: number, layout: PanoramaLayout = roomPanoramaLayout) {
  return Math.max(-layout.maxPitch, Math.min(layout.maxPitch, degrees))
}

export function wrapAngle(degrees: number) {
  return ((degrees % 360) + 360) % 360
}

export function signedAngle(degrees: number) {
  return wrapAngle(degrees + 180) - 180
}

export function turnDistance(from: number, to: number) {
  return wrapAngle(to - from + 180) - 180
}

export function projectPanoramaSpot(
  x: number,
  y: number,
  yaw: number,
  pitch: number,
  aspect: number,
  layout: PanoramaLayout = roomPanoramaLayout,
) {
  const angle = (layout.startYaw + x * 3.6 - yaw) * radiansPerDegree
  const elevation = (0.5 - y / 100) * layout.verticalSpan * radiansPerDegree
  const inclination = clampPitch(pitch, layout) * radiansPerDegree
  const levelDepth = Math.cos(angle) * Math.cos(elevation)
  const height = Math.sin(elevation)
  const depth = levelDepth * Math.cos(inclination) + height * Math.sin(inclination)
  if (depth <= 0) return null

  const horizontal = Math.sin(angle) * Math.cos(elevation)
  const vertical = height * Math.cos(inclination) - levelDepth * Math.sin(inclination)
  const { halfWidth, halfHeight } = roomFieldOfView(aspect, layout)
  const left = 50 + (50 * horizontal) / (halfWidth * depth)
  const top = 50 - (50 * vertical) / (halfHeight * depth)
  return left >= -10 && left <= 110 && top >= -10 && top <= 110 ? { left, top } : null
}

export function activeZoneAtYaw(yaw: number): CardId {
  let closest: CardId = 'projects'
  let bestDist = Infinity
  for (const zone of roomZones) {
    const dist = Math.abs(turnDistance(yaw, zone.yaw))
    if (dist < bestDist) {
      bestDist = dist
      closest = zone.id
    }
  }
  return closest
}

const VIEW_STORAGE_KEY = 'continue-room-view-v1'

export function saveRoomView(yaw: number, pitch: number) {
  try {
    sessionStorage.setItem(
      VIEW_STORAGE_KEY,
      JSON.stringify({ yaw: signedAngle(yaw), pitch: clampPitch(pitch) }),
    )
  } catch {
    // Ignore storage errors in private mode.
  }
}

export function loadSavedRoomView(): { yaw: number; pitch: number } | null {
  try {
    const raw = sessionStorage.getItem(VIEW_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { yaw?: unknown; pitch?: unknown }
    if (typeof parsed.yaw === 'number' && typeof parsed.pitch === 'number') {
      return { yaw: signedAngle(parsed.yaw), pitch: clampPitch(parsed.pitch) }
    }
  } catch {
    // Ignore malformed values.
  }
  return null
}
