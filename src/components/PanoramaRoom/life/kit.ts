import { PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Track } from '../roomModel'

export function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

/** Kicktails bend toward -Z (the grip side), with subtle lateral concave across X. */
const deckContour = (x: number, y: number, length: number, width: number) =>
  -1.65 * Math.max(0, Math.abs(y) - length * 0.28) ** 2 - 0.0035 * (x / (width / 2)) ** 2

function pillPoint(u: number, v: number, length: number, width: number, inset = 0): [number, number] {
  const r = width / 2 - inset
  const half = length / 2 - inset
  const straight = half - r
  const y = v * half
  const over = Math.max(0, Math.abs(y) - straight)
  const halfW = over > 0 ? Math.sqrt(Math.max(0, r * r - over * over)) : r
  return [u * halfW, y]
}

/**
 * Watertight 7-ply maple skateboard deck built on a regular stadium-pill grid
 * so kicktails and concave deform smoothly without long Earcut chords.
 * Grip side faces -Z (z = 0), truck/graphic side faces +Z (z = thickness).
 */
export function deckGeometry(track: Track, length = 0.76, width = 0.2, thickness = 0.013) {
  const cols = 12
  const rows = 36
  const top = new PlaneGeometry(1, 1, cols, rows)
  top.rotateY(Math.PI) // outward normal toward -Z (grip side)
  const bot = new PlaneGeometry(1, 1, cols, rows) // outward normal toward +Z (graphic side)

  for (const [sheet, zOff, flipX] of [[top, 0, -1], [bot, thickness, 1]] as const) {
    const pos = sheet.getAttribute('position')
    const uv = sheet.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) * 2 * flipX
      const v = pos.getY(i) * 2
      const [x, y] = pillPoint(u, v, length, width)
      pos.setXYZ(i, x, y, zOff + deckContour(x, y, length, width))
      uv.setXY(i, x / width + 0.5, y / length + 0.5)
    }
    sheet.computeVertexNormals()
  }

  // Perimeter rail around the stadium outline.
  const perimeter: Array<[number, number]> = []
  for (let j = 0; j <= rows; j++) perimeter.push(pillPoint(1, -1 + (2 * j) / rows, length, width))
  for (let i = cols - 1; i >= 1; i--) perimeter.push(pillPoint(-1 + (2 * i) / cols, 1, length, width))
  for (let j = rows; j >= 0; j--) perimeter.push(pillPoint(-1, -1 + (2 * j) / rows, length, width))
  for (let i = 1; i <= cols - 1; i++) perimeter.push(pillPoint(-1 + (2 * i) / cols, -1, length, width))

  const rim = new PlaneGeometry(1, 1, perimeter.length, 1)
  const rimPos = rim.getAttribute('position')
  const rimUv = rim.getAttribute('uv')
  for (let row = 0; row <= 1; row++) {
    const zOff = row === 0 ? 0 : thickness
    for (let k = 0; k <= perimeter.length; k++) {
      const [x, y] = perimeter[k % perimeter.length]
      const idx = row * (perimeter.length + 1) + k
      rimPos.setXYZ(idx, x, y, zOff + deckContour(x, y, length, width))
      rimUv.setXY(idx, k / perimeter.length, row)
    }
  }
  rim.computeVertexNormals()

  const merged = mergeGeometries([top, bot, rim], false)!
  top.dispose()
  bot.dispose()
  rim.dispose()
  return track(merged)
}

/** Stadium-pill surface sheet matching {@link deckGeometry}'s exact grid (for grip tape or bottom art). */
export function deckFaceGeometry(
  track: Track,
  length = 0.76,
  width = 0.2,
  zOffset = -0.0009,
  inset = 0.003,
  faceNegativeZ = true,
) {
  const cols = 12
  const rows = 36
  const geo = new PlaneGeometry(1, 1, cols, rows)
  if (faceNegativeZ) geo.rotateY(Math.PI)
  const flipX = faceNegativeZ ? -1 : 1
  const pos = geo.getAttribute('position')
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2 * flipX
    const v = pos.getY(i) * 2
    const [x, y] = pillPoint(u, v, length, width, inset)
    pos.setXYZ(i, x, y, zOffset + deckContour(x, y, length, width))
    uv.setXY(i, x / width + 0.5, y / length + 0.5)
  }
  geo.computeVertexNormals()
  return track(geo)
}
