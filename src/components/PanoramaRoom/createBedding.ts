import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Mesh,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  Vector3,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { roomModel, type Track, type XYZ } from './roomModel'
import type { RoomFinish } from './roomToon'
import { paintConfetti, textileTexture } from './textilePatterns'
import { bedFabrics } from './bedFabrics'
import { shiroCushion } from './shiroCushion'

type Cushion = 'shin-chan' | 'shiro'

const ink = '#2A1D1B'
const peach = '#F9B07E'
const ivory = '#FFF7EA'
const shirtRed = '#DC392F'

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  tilt = 0,
) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

// Closed 2D silhouette on a 256×220 logical grid for the 3D stuffed plush cushions.
function traceCushionOutline(
  path: Pick<CanvasRenderingContext2D, 'moveTo' | 'bezierCurveTo' | 'closePath'>,
  character: Cushion,
) {
  if (character === 'shin-chan') {
    // Iconic sideways chubby cheek on the right, ear on the left, and red shirt collar rim underneath
    path.moveTo(26, 118)
    path.bezierCurveTo(10, 108, 12, 84, 30, 82)
    path.bezierCurveTo(30, 40, 62, 14, 114, 15)
    path.bezierCurveTo(166, 16, 198, 44, 206, 80)
    path.bezierCurveTo(234, 86, 244, 118, 230, 144)
    path.bezierCurveTo(218, 166, 192, 174, 168, 178)
    path.bezierCurveTo(148, 202, 82, 206, 48, 184)
    path.bezierCurveTo(28, 170, 22, 142, 26, 118)
  } else {
    // Fluffy white Shiro / kitty-eared plush head with plump cheeks and top cap bump
    path.moveTo(26, 98)
    path.bezierCurveTo(14, 60, 26, 22, 60, 34)
    path.bezierCurveTo(80, 42, 92, 30, 128, 30)
    path.bezierCurveTo(164, 30, 176, 42, 196, 34)
    path.bezierCurveTo(230, 22, 242, 60, 230, 98)
    path.bezierCurveTo(248, 134, 234, 176, 194, 186)
    path.bezierCurveTo(156, 202, 100, 202, 62, 186)
    path.bezierCurveTo(22, 176, 8, 134, 26, 98)
  }
  path.closePath()
}

export function paintCharacterFace(ctx: CanvasRenderingContext2D, character: Cushion, withCollar = true) {
  ctx.save()
  ctx.beginPath()
  traceCushionOutline(ctx, character)
  ctx.fillStyle = character === 'shin-chan' ? peach : ivory
  ctx.fill()
  ctx.save()
  ctx.clip()

  if (character === 'shin-chan') {
    // Red T-shirt collar/shoulder band along the lower rim (matching reference plush)
    if (withCollar) {
      ctx.beginPath()
      ctx.moveTo(8, 134)
      ctx.bezierCurveTo(54, 162, 136, 170, 204, 152)
      ctx.lineTo(215, 220)
      ctx.lineTo(8, 220)
      ctx.closePath()
      ctx.fillStyle = shirtRed
      ctx.fill()
      ctx.strokeStyle = ink
      ctx.lineWidth = 5.5
      ctx.beginPath()
      ctx.moveTo(12, 135)
      ctx.bezierCurveTo(56, 162, 136, 170, 200, 153)
      ctx.stroke()
    }

    // Smooth jet-black hair cap hugging top & left side behind ear
    ctx.beginPath()
    ctx.moveTo(26, 86)
    ctx.bezierCurveTo(42, 86, 46, 62, 68, 50)
    ctx.bezierCurveTo(104, 34, 162, 42, 194, 72)
    ctx.bezierCurveTo(202, 79, 208, 76, 210, 66)
    ctx.lineTo(220, 4)
    ctx.lineTo(12, 4)
    ctx.closePath()
    ctx.fillStyle = ink
    ctx.fill()

    // Ear inner line
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(33, 102, 9, 0.5, 2.6)
    ctx.stroke()

    // Signature super-thick double-arch black eyebrows
    ctx.strokeStyle = ink
    ctx.lineWidth = 13.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(68, 82)
    ctx.quadraticCurveTo(88, 58, 112, 75)
    ctx.moveTo(136, 73)
    ctx.quadraticCurveTo(160, 55, 181, 78)
    ctx.stroke()

    // Iconic Shin-chan big oval black eyes with large crisp white oval centers
    for (const [ex, ey, rx, ry] of [
      [94, 106, 19, 20],
      [154, 104, 19, 20],
    ] as const) {
      ellipse(ctx, ex, ey, rx, ry, ink, -0.1)
      ellipse(ctx, ex + 1, ey, rx * 0.48, ry * 0.48, '#FFFFFF', -0.1)
    }

    // Warm rosy cheeks & cute open 'o' mouth shifted toward his chubby right cheek
    ellipse(ctx, 64, 132, 13, 6.5, '#F0856E', 0.08)
    ellipse(ctx, 196, 128, 16, 8.5, '#F0856E', -0.08)

    ctx.fillStyle = '#B83932'
    ctx.strokeStyle = ink
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.ellipse(166, 146, 12.5, 14.5, -0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ellipse(ctx, 167, 151, 7.5, 5.5, '#F27D72', -0.1)
  } else {
    // Cute bright-red plush cap / bow accent on top of Shiro's fluffy head (matching reference photo)
    ctx.beginPath()
    ctx.moveTo(76, 40)
    ctx.bezierCurveTo(96, 20, 160, 20, 180, 40)
    ctx.bezierCurveTo(168, 56, 88, 56, 76, 40)
    ctx.closePath()
    ctx.fillStyle = '#E24339'
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.stroke()
    ellipse(ctx, 114, 39, 5, 3.2, '#FFF5E8', -0.2)

    // Soft pink inner ear blush
    ellipse(ctx, 50, 58, 13, 8, '#F3B6B0', 0.65)
    ellipse(ctx, 206, 58, 13, 8, '#F3B6B0', -0.65)

    // Cute button/curved eyes, rosy cheeks & fluffy puppy nose/whisker mark
    ctx.fillStyle = ink
    ellipse(ctx, 88, 112, 5.5, 7, ink)
    ellipse(ctx, 168, 112, 5.5, 7, ink)
    ellipse(ctx, 89.5, 109.5, 2, 2.4, '#FFFFFF')
    ellipse(ctx, 169.5, 109.5, 2, 2.4, '#FFFFFF')

    ellipse(ctx, 68, 128, 13, 6.5, '#F4B0AA')
    ellipse(ctx, 188, 128, 13, 6.5, '#F4B0AA')

    // Little dark nose & adorable moustache/mouth curve
    ellipse(ctx, 128, 124, 8.5, 5.5, ink)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(112, 135)
    ctx.quadraticCurveTo(120, 144, 128, 132)
    ctx.quadraticCurveTo(136, 144, 144, 135)
    ctx.stroke()
  }

  ctx.restore()
  ctx.beginPath()
  traceCushionOutline(ctx, character)
  ctx.strokeStyle = ink
  ctx.lineWidth = 6.5
  ctx.stroke()
  ctx.restore()
}

// Full-body Shin-chan & Shiro prints for the sunny yellow duvet (red shirt + yellow shorts!)
function paintDuvetCharacter(ctx: CanvasRenderingContext2D, character: Cushion) {
  if (character === 'shin-chan') {
    ctx.save()
    // Little yellow shorts & red short-sleeve T-shirt underneath head
    ctx.lineWidth = 5
    ctx.strokeStyle = ink
    ctx.fillStyle = '#FCE154'
    ctx.beginPath()
    ctx.roundRect(74, 210, 92, 34, 14)
    ctx.fill()
    ctx.stroke()

    // Little peach arms waving out from sleeves
    ctx.fillStyle = peach
    for (const [ax, ay, rot] of [
      [52, 182, 0.45],
      [188, 178, -0.45],
    ] as const) {
      ctx.save()
      ctx.translate(ax, ay)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    // Bright red T-shirt torso
    ctx.fillStyle = shirtRed
    ctx.beginPath()
    ctx.moveTo(56, 162)
    ctx.bezierCurveTo(44, 178, 52, 216, 72, 220)
    ctx.lineTo(170, 220)
    ctx.bezierCurveTo(190, 216, 196, 176, 180, 160)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.translate(0, -8)
    paintCharacterFace(ctx, 'shin-chan', false)
    ctx.restore()
  } else {
    ctx.save()
    // Fluffy cotton-candy body underneath Shiro's head
    ctx.fillStyle = ivory
    ctx.strokeStyle = ink
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(128, 198, 56, 30, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    paintCharacterFace(ctx, 'shiro', false)
    ctx.restore()
  }
}

// Sample the 2D Bezier cushion silhouette into a smooth polar radius table R(theta)
function buildPolarProfile(character: Cushion, cx: number, cy: number, bins = 360) {
  const shape = new Shape()
  traceCushionOutline(
    {
      moveTo: (x, y) => shape.moveTo(x, y),
      bezierCurveTo: (a, b, c, d, x, y) => shape.bezierCurveTo(a, b, c, d, x, y),
      closePath: () => shape.closePath(),
    },
    character,
  )
  const pts = shape.getSpacedPoints(900)
  const radii = new Float32Array(bins)
  const counts = new Uint16Array(bins)
  for (const p of pts) {
    const dx = p.x - cx
    const dy = cy - p.y
    let angle = Math.atan2(dy, dx)
    if (angle < 0) angle += Math.PI * 2
    const idx = Math.min(bins - 1, Math.floor((angle / (Math.PI * 2)) * bins))
    radii[idx] += Math.hypot(dx, dy)
    counts[idx]++
  }
  for (let i = 0; i < bins; i++) {
    if (counts[i] > 0) radii[i] /= counts[i]
  }
  for (let pass = 0; pass < 4; pass++) {
    const copy = radii.slice()
    for (let i = 0; i < bins; i++) {
      const prev = copy[(i - 1 + bins) % bins] || copy[i]
      const curr = copy[i] || prev
      const next = copy[(i + 1) % bins] || curr
      radii[i] = prev * 0.25 + curr * 0.5 + next * 0.25
    }
  }
  return (theta: number) => {
    let a = theta % (Math.PI * 2)
    if (a < 0) a += Math.PI * 2
    const pos = (a / (Math.PI * 2)) * bins
    const i0 = Math.floor(pos) % bins
    const i1 = (i0 + 1) % bins
    const frac = pos - Math.floor(pos)
    return radii[i0] * (1 - frac) + radii[i1] * frac
  }
}

// Build a water-tight, rounded-edge 3D quilt/blanket mesh with genuine plush loft & overhang
function createQuiltGeometry(
  segU: number,
  segV: number,
  topLoft: number,
  bottomLoft: number,
  rimU: number,
  rimV: number,
  centerAt: (u: number, v: number) => XYZ,
) {
  const param = (i: number, n: number) => {
    const t = i / n
    return 0.54 * t + 0.46 * (0.5 - 0.5 * Math.cos(Math.PI * t))
  }

  const uVals = Array.from({ length: segU + 1 }, (_, i) => param(i, segU))
  const vVals = Array.from({ length: segV + 1 }, (_, j) => param(j, segV))

  // Sample once and use neighbouring grid points for the two tangents. In particular
  // the throw is itself an offset of the duvet, so resampling it per tangent is costly.
  const centers = vVals.flatMap(v => uVals.map(u => {
    // Ease the square cut into a rounded, sewn corner on both skins.
    const a = Math.max(0, 1 - Math.min(u, 1 - u) / rimU)
    const b = Math.max(0, 1 - Math.min(v, 1 - v) / rimV)
    const inset = 0.28 * (a * b) ** 1.6
    return centerAt(u + Math.sign(0.5 - u) * inset * rimU, v + Math.sign(0.5 - v) * inset * rimV)
  }))
  const dU = new Vector3()
  const dV = new Vector3()
  const normalAt = (cell: number) => {
    const pU0 = centers[cell - 1]
    const pU1 = centers[cell + 1]
    const pV0 = centers[cell - (segU + 1)]
    const pV1 = centers[cell + (segU + 1)]
    dU.set(pU1[0] - pU0[0], pU1[1] - pU0[1], pU1[2] - pU0[2])
    dV.set(pV1[0] - pV0[0], pV1[1] - pV0[1], pV1[2] - pV0[2])
    dV.cross(dU).normalize()
    return [dV.x, dV.y, dV.z]
  }

  const positions: number[] = []
  const topGrid = new Int32Array((segU + 1) * (segV + 1))
  const botGrid = new Int32Array((segU + 1) * (segV + 1))

  const pushVertex = (x: number, y: number, z: number) => {
    const idx = positions.length / 3
    positions.push(x, y, z)
    return idx
  }

  for (let j = 0; j <= segV; j++) {
    const v = vVals[j]
    const ev = Math.min(1, Math.min(v, 1 - v) / rimV)
    for (let i = 0; i <= segU; i++) {
      const u = uVals[i]
      const eu = Math.min(1, Math.min(u, 1 - u) / rimU)
      const e = Math.min(eu, ev)
      const bullnose = Math.sqrt(Math.max(0, e * (2 - e)))
      const cell = j * (segU + 1) + i
      const [px, py, pz] = centers[cell]

      if (i === 0 || i === segU || j === 0 || j === segV) {
        const shared = pushVertex(px, py, pz)
        topGrid[cell] = shared
        botGrid[cell] = shared
      } else {
        const [nx, ny, nz] = normalAt(cell)
        const up = topLoft * bullnose
        const dn = bottomLoft * bullnose
        topGrid[cell] = pushVertex(px + nx * up, py + ny * up, pz + nz * up)
        botGrid[cell] = pushVertex(px - nx * dn, py - ny * dn, pz - nz * dn)
      }
    }
  }

  const indices: number[] = []
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const c00 = j * (segU + 1) + i
      const c10 = c00 + 1
      const c01 = c00 + (segU + 1)
      const c11 = c01 + 1

      indices.push(topGrid[c00], topGrid[c01], topGrid[c11])
      indices.push(topGrid[c00], topGrid[c11], topGrid[c10])

      indices.push(botGrid[c00], botGrid[c11], botGrid[c01])
      indices.push(botGrid[c00], botGrid[c10], botGrid[c11])
    }
  }

  // Use the top skin (including the rolled hem), not the flat parameter grid, to
  // measure each strip. Both sides meet at identical UVs along the sewn edge.
  const uvs = new Float32Array(positions.length / 3 * 2)
  function unwrap(strips: number, segments: number, stride: number, step: number, axis: 0 | 1) {
    const distances = new Float32Array(segments + 1)
    let length = 0
    for (let row = 0; row <= strips; row++) {
      const start = row * stride
      for (let i = 1; i <= segments; i++) {
        const cell = start + i * step
        const a = topGrid[cell - step] * 3
        const b = topGrid[cell] * 3
        distances[i] = distances[i - 1] + Math.hypot(
          positions[b] - positions[a], positions[b + 1] - positions[a + 1], positions[b + 2] - positions[a + 2],
        )
      }
      const total = distances[segments]
      if (row === Math.floor(strips / 2)) length = total
      for (let i = 0; i <= segments; i++) {
        const cell = start + i * step
        const t = distances[i] / total
        uvs[2 * topGrid[cell] + axis] = uvs[2 * botGrid[cell] + axis] = axis === 0 ? t : 1 - t
      }
    }
    return length
  }
  const width = unwrap(segV, segU, segU + 1, 1, 0)
  const height = unwrap(segU, segV, 1, segU + 1, 1)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geo.setAttribute('uv', new BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return { geometry: geo, width, height }
}

export function createBedding(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  const { box, group, mesh, oval } = roomModel(track, finish)

  const panel = bedFabrics(parent, track, finish, anisotropy, wake)
  const sheet = track(new RoundedBoxGeometry(1.46, 0.22, 1.71, 2, 0.068))
  const { position, uv } = sheet.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 1.46 + 0.5, 0.5 - position.getZ(i) / 1.71)
  }
  panel('sheet', sheet, null, 'cotton', 1.46, 1.71, [0, 0.282, 0.065])

  const resolution = window.matchMedia('(any-pointer: coarse)').matches || anisotropy < 4 ? 1024 : 2048

  // Work in units of fabric length. The UVs below follow the arc of the folded surface.
  function print(width: number, height: number, style: 'duvet' | 'cuff' | 'fleece') {
    const isThrow = style === 'fleece'
    const isCuff = style === 'cuff'
    const size = isThrow ? 1024 : resolution
    const rows = isCuff ? size / 4 : size
    return track(textileTexture(size, rows, anisotropy, ctx => {
      ctx.scale(size / width, rows / height)
      ctx.fillStyle = isThrow ? '#2069BC' : isCuff ? '#FFC64A' : '#FFBF29'
      ctx.fillRect(0, 0, width, height)
      const cols = isThrow ? 7 : isCuff ? 5 : 6
      const lines = isThrow ? 4 : isCuff ? 1 : 4
      const dx = width / cols
      const start = isCuff || isThrow ? 0 : 0.224
      const dy = (height - start) / lines
      const colors = ['#FFEDCA', '#F06456', '#63AB79']
      for (let row = 0; row < lines; row++) {
        for (let col = 0; col < cols; col++) {
          const id = row * cols + col
          const x = dx * (col + 0.5)
          const y = start + dy * (row + 0.5)
          if (isThrow) {
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(Math.sin(id * 17) * 0.22)
            ctx.fillStyle = colors[(col + 2 * row + Math.floor(col / 3)) % 3]
            ctx.beginPath()
            if (id % 2) {
              ctx.rotate(Math.PI / 4)
              ctx.roundRect(-0.024, -0.024, 0.048, 0.048, 0.006)
            } else {
              for (let k = 0; k < 10; k++) {
                const a = (k / 5 - 0.5) * Math.PI
                const r = k % 2 ? 0.017 : 0.037
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
              }
              ctx.closePath()
            }
            ctx.fill()
            ctx.restore()
          } else {
            // The two pleated foot corners carry small accents, away from the face prints.
            if (row === lines - 1 && !isCuff && (col === 0 || col === cols - 1)) {
              paintConfetti(ctx, x, y, 0.058, 3, true)
              continue
            }
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(0.115 * Math.sin(id * 7 + 2))
            const scale = (isCuff ? 0.19 : 0.21) / 240
            ctx.scale(scale, scale)
            ctx.translate(-128, -124)
            paintDuvetCharacter(ctx, (isCuff ? col === 2 : (col + row) % 3 === 0) ? 'shiro' : 'shin-chan')
            ctx.restore()
            for (let k = 0; k < 2; k++) {
              const ox = (k ? 1 : -1) * dx * 0.38
              const oy = (k ? -1 : 1) * dy * (0.26 + Math.sin(id * 5) * 0.04)
              paintConfetti(ctx, x + ox, y + oy, 0.052, id * 3 + k, true)
            }
          }
        }
      }
      // A doubled binding with a narrow line of contrasting running stitch.
      const hem = isThrow ? 0.022 : 0.025
      ctx.lineJoin = 'round'
      ctx.strokeStyle = isThrow ? '#124A8C' : '#CB7918'
      ctx.lineWidth = hem * 2
      ctx.strokeRect(0, 0, width, height)
      ctx.strokeStyle = isThrow ? '#538FCB' : '#F49720'
      ctx.lineWidth = hem * 0.65
      ctx.strokeRect(hem * 0.47, hem * 0.47, width - hem * 0.94, height - hem * 0.94)
      ctx.lineCap = 'round'
      ctx.strokeStyle = isThrow ? '#BBD6E9' : '#FFEDB0'
      ctx.lineWidth = 0.0022
      ctx.setLineDash([0.007, 0.006])
      const d = hem * 0.73
      ctx.strokeRect(d, d, width - d * 2, height - d * 2)
    }))
  }

  // Straight cloth turns through a quarter circle before hanging vertically.
  // Parameterise the bend by length so the top and overhang share a tangent.
  function bend(t: number, radius: number) {
    const distance = t * (radius * Math.PI / 2 + 0.31 - radius)
    const angle = Math.min(Math.PI / 2, distance / radius)
    return { out: radius * Math.sin(angle), drop: radius * (1 - Math.cos(angle)) + distance - radius * angle }
  }

  function duvetSurface(u: number, v: number): XYZ {
    const side = Math.max(0, (Math.abs(u - 0.5) - 0.4) / 0.1)
    const foot = Math.max(0, (v - 0.87) / 0.13)
    const edge = bend(side, 0.098)
    const end = bend(foot, 0.122)
    const sign = Math.sign(u - 0.5)
    const corner = side * foot
    const drape = Math.max(side, foot)
    const puff = (1 - drape) * (
      Math.sin(u * 10) * Math.sin(v * 10) * 0.012 + Math.sin(u * 9.5 + v * 4.2) * 0.006 +
      Math.cos(u * 5.2 - v * 6.4) * 0.007 + Math.sin(u * 21 - v * 7) * 0.003
    )
    const x = sign * (Math.min(1, Math.abs(u - 0.5) / 0.4) * 0.695 + edge.out +
      Math.sin(v * 18 + side * 2) * side * 0.012 * (1 - foot) + corner * (0.060 - 0.074 * foot))
    const z = -0.21 + Math.min(0.87, v) * (1.07 / 0.87) + end.out +
      Math.sin(u * 20 + foot * 2) * foot * 0.012 * (1 - side) + corner * (0.060 - 0.074 * side)
    const drop = (edge.drop ** 5 + end.drop ** 5) ** 0.2 * (1 - 0.095 * corner)
    return [x, 0.402 + puff - drop + drape * Math.sin(u * 15 + v * 7) * 0.009, z]
  }

  const duvetNormal = (u: number, v: number): XYZ => {
    const e = 0.005
    const pU0 = duvetSurface(u - e, v)
    const pU1 = duvetSurface(u + e, v)
    const pV0 = duvetSurface(u, v - e)
    const pV1 = duvetSurface(u, v + e)
    const a = new Vector3(pU1[0] - pU0[0], pU1[1] - pU0[1], pU1[2] - pU0[2])
    const b = new Vector3(pV1[0] - pV0[0], pV1[1] - pV0[1], pV1[2] - pV0[2])
    b.cross(a).normalize()
    return [b.x, b.y, b.z]
  }

  function cover(style: 'duvet' | 'cuff' | 'fleece', sheet: ReturnType<typeof createQuiltGeometry>) {
    const { geometry, width, height } = sheet
    panel(style, track(geometry), print(width, height, style), style === 'fleece' ? 'fleece' : 'cotton', width, height)
  }
  cover('duvet', createQuiltGeometry(80, 64, 0.028, 0.01, 0.04, 0.05, duvetSurface))

  cover('cuff', createQuiltGeometry(76, 22, 0.036, 0.014, 0.04, 0.18, (s, t) => {
    const v = -0.053 + 0.244 * t
    const [x, y, z] = duvetSurface(s, v)
    const [nx, ny, nz] = duvetNormal(s, v)
    const lift = 0.042 + Math.sin(t * Math.PI) * 0.017 + Math.sin(s * 18) * 0.004
    return [x + nx * lift, y + ny * lift, z + nz * lift]
  }))

  cover('fleece', createQuiltGeometry(58, 44, 0.017, 0.007, 0.05, 0.065, (s, t) => {
    const u = 0.53 + s * 0.458 + (1 - s) * ((t - 0.5) * 0.095 + Math.sin(t * 5.8) * 0.02)
      + s * 0.009 * Math.sin(t * 7)
    const v = 0.33 + t * 0.48 - (s - 0.5) * 0.105 + Math.cos(s * 5.0) * 0.018
    const [x, y, z] = duvetSurface(u, v)
    const [nx, ny, nz] = duvetNormal(u, v)
    const hanging = Math.max(0, (u - 0.89) / 0.11)
    const fold = Math.sin(t * 20 + s * 6) * 0.5 + 0.5
    const ripple = 0.009 * Math.sin(s * 15 + t * 5) + 0.006 * Math.cos(s * 8 - t * 10)
    const lift = 0.05 + ripple + (0.012 + 0.026 * hanging) * fold ** 3
    return [x + nx * lift, y + ny * lift, z + nz * lift]
  }))

  // Large plump sunny-yellow geometric-print head pillows leaning against the oak headboard
  const pillowMap = track(
    textileTexture(512, 384, anisotropy, ctx => {
      const grad = ctx.createLinearGradient(0, 0, 0, 384)
      grad.addColorStop(0, '#FAD15D')
      grad.addColorStop(1, '#EEB334')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 512, 384)
      ctx.strokeStyle = 'rgba(255, 246, 214, 0.55)'
      ctx.lineWidth = 6
      ctx.strokeRect(14, 14, 484, 356)
      for (let i = 0; i < 15; i++) {
        paintConfetti(
          ctx,
          56 + (i % 5) * 100 + Math.sin(i * 2.2) * 16,
          64 + Math.floor(i / 5) * 124 + Math.cos(i * 1.7) * 16,
          30 + (i % 3) * 6,
          i + 1,
          true,
        )
      }
    }),
  )
  const headPillowGeo = track(new SphereGeometry(1, 36, 26))
  {
    headPillowGeo.rotateX(Math.PI / 2)
    const pos = headPillowGeo.attributes.position
    const uv = headPillowGeo.attributes.uv
    const sq = (val: number, exp: number) => Math.sign(val) * Math.abs(val) ** exp
    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i)
      const y0 = pos.getY(i)
      const z0 = pos.getZ(i)
      const cornerEar = 1 + 0.14 * (x0 * x0) * (y0 * y0)
      const px = sq(x0, 0.72) * 0.355 * cornerEar
      const py = sq(y0, 0.72) * 0.232 * cornerEar
      const pz = sq(z0, 0.82) * 0.098 * (1 - 0.32 * (x0 * x0 * y0 * y0))
      pos.setXYZ(i, px, py, pz)
      uv.setXY(i, px / 0.74 + 0.5, py / 0.49 + 0.5)
    }
    headPillowGeo.computeVertexNormals()
  }
  for (const [px, tiltZ] of [
    [-0.365, 0.04],
    [0.365, -0.04],
  ] as const) {
    const headPillow = panel(px < 0 ? 'left' : 'right', px < 0 ? headPillowGeo : track(headPillowGeo.clone()),
      pillowMap, 'cotton', 0.74, 0.49, [px, 0.578, -0.67])
    headPillow.rotation.set(-0.35, 0, tiltZ)
  }

  shiroCushion(parent, track, panel)
  {
    const character = 'shin-chan'
    const radiusAt = buildPolarProfile(character, 128, 112)
    const baseSphere = new SphereGeometry(1, 64, 32)
    baseSphere.rotateX(Math.PI / 2)
    const srcPos = baseSphere.attributes.position
    const tmpPos = new Float32Array(srcPos.count * 3)
    const isFront = new Uint8Array(srcPos.count)

    for (let i = 0; i < srcPos.count; i++) {
      const ux = srcPos.getX(i)
      const uy = srcPos.getY(i)
      const uz = srcPos.getZ(i)
      const rho = Math.min(1, Math.hypot(ux, uy))
      const theta = Math.atan2(uy, ux)
      const r = radiusAt(theta)
      const s = rho ** 0.92
      const cx = 128 + Math.cos(theta) * r * s
      const cy = 112 - Math.sin(theta) * r * s
      const cz = Math.sign(uz) * Math.abs(uz) ** 0.72 * 22 * (1 - 0.12 * rho * rho)
      tmpPos[i * 3] = (cx - 128) * 0.00285
      tmpPos[i * 3 + 1] = (112 - cy) * 0.00285
      tmpPos[i * 3 + 2] = cz * 0.00285
      isFront[i] = uz >= -0.001 ? 1 : 0
    }
    baseSphere.setAttribute('position', new BufferAttribute(tmpPos, 3))
    baseSphere.computeVertexNormals()

    // Duplicate back-side equator UVs while preserving exact welded normals so back of pillow is solid plush fabric
    const srcNorm = baseSphere.attributes.normal
    const srcIdx = baseSphere.index!
    const outPos: number[] = []
    const outNorm: number[] = []
    const outUv: number[] = []
    const frontMap = new Int32Array(srcPos.count).fill(-1)
    const backMap = new Int32Array(srcPos.count).fill(-1)

    const emitVert = (src: number, frontSide: boolean) => {
      const table = frontSide ? frontMap : backMap
      if (table[src] !== -1) return table[src]
      const idx = outPos.length / 3
      const vx = tmpPos[src * 3]
      const vy = tmpPos[src * 3 + 1]
      const vz = tmpPos[src * 3 + 2]
      outPos.push(vx, vy, vz)
      outNorm.push(srcNorm.getX(src), srcNorm.getY(src), srcNorm.getZ(src))
      if (frontSide) {
        const cx = vx / 0.00285 + 128
        const cy = 112 - vy / 0.00285
        outUv.push(cx / 256, 1 - cy / 220)
      } else {
        outUv.push(0.03, 0.97)
      }
      table[src] = idx
      return idx
    }

    const outIndices: number[] = []
    for (let t = 0; t < srcIdx.count; t += 3) {
      const a = srcIdx.getX(t)
      const b = srcIdx.getX(t + 1)
      const c = srcIdx.getX(t + 2)
      const triFront = isFront[a] && isFront[b] && isFront[c]
      outIndices.push(emitVert(a, Boolean(triFront)), emitVert(b, Boolean(triFront)), emitVert(c, Boolean(triFront)))
    }
    baseSphere.dispose()

    const plushGeo = track(new BufferGeometry())
    plushGeo.setAttribute('position', new BufferAttribute(new Float32Array(outPos), 3))
    plushGeo.setAttribute('normal', new BufferAttribute(new Float32Array(outNorm), 3))
    plushGeo.setAttribute('uv', new BufferAttribute(new Float32Array(outUv), 2))
    plushGeo.setIndex(outIndices)

    const cushionMap = track(
      textileTexture(512, 440, anisotropy, ctx => {
        ctx.scale(2, 2)
        ctx.fillStyle = shirtRed
        ctx.fillRect(0, 0, 256, 220)
        paintCharacterFace(ctx, character, true)
      }),
    )
    const cushion = panel('plush', plushGeo, cushionMap, 'minky', 0.73, 0.627, [-0.32, 0.582, -0.495])
    cushion.rotation.set(-0.42, 0, 0.07)
  }

  // 5. Leaning pastel illustrated comic/art cards on the headboard display ledge (matching reference photo)
  for (const [idx, lx, w, h, bgHex] of [
    [0, -0.49, 0.17, 0.22, '#FAF0DA'],
    [1, -0.31, 0.165, 0.215, '#FBF3E2'],
    [2, 0.03, 0.125, 0.155, '#F6B8BE'],
  ] as const) {
    const cardGroup = group(parent, [lx, 0.801, -0.925], idx === 2 ? -0.08 : 0.04 * (idx ? -1 : 1))
    cardGroup.rotation.x = -0.14
    box(cardGroup, [w, h, 0.012], [0, h / 2, 0], finish(bgHex), 0.004)
    const artMap = track(
      textileTexture(128, 160, anisotropy, ctx => {
        ctx.fillStyle = bgHex
        ctx.fillRect(0, 0, 128, 160)
        ctx.strokeStyle = 'rgba(88, 62, 48, 0.25)'
        ctx.lineWidth = 3
        ctx.strokeRect(8, 8, 112, 144)
        if (idx < 2) {
          for (let k = 0; k < 5; k++) {
            paintConfetti(ctx, 28 + (k % 2) * 68, 34 + Math.floor(k / 2) * 46, 22, k + idx * 3, true)
          }
          ctx.save()
          ctx.translate(64, 88)
          ctx.scale(0.32, 0.32)
          ctx.translate(-128, -112)
          paintCharacterFace(ctx, idx === 0 ? 'shin-chan' : 'shiro', true)
          ctx.restore()
        } else {
          ellipse(ctx, 64, 78, 28, 26, '#FFE7EA')
          ellipse(ctx, 54, 74, 4, 5, ink)
          ellipse(ctx, 74, 74, 4, 5, ink)
          ellipse(ctx, 64, 84, 7, 5, '#E45B64')
        }
      }),
    )
    const artPlane = mesh(
      cardGroup,
      track(new PlaneGeometry(w - 0.016, h - 0.016)),
      finish('#FFFFFF', { map: artMap, side: DoubleSide }),
      [0, h / 2, 0.007],
    )
    artPlane.userData.noOutline = true
  }

  // 6. Soft cream cloud/bear-outline tufted rug tucked under the front-outer corner of the bed
  const rugShape = new Shape()
  rugShape.moveTo(-0.48, 0.04)
  rugShape.bezierCurveTo(-0.56, -0.22, -0.34, -0.40, -0.10, -0.35)
  rugShape.bezierCurveTo(0.08, -0.44, 0.38, -0.40, 0.48, -0.18)
  rugShape.bezierCurveTo(0.60, 0.02, 0.52, 0.28, 0.28, 0.34)
  rugShape.bezierCurveTo(0.10, 0.44, -0.22, 0.42, -0.36, 0.28)
  rugShape.bezierCurveTo(-0.50, 0.22, -0.52, 0.12, -0.48, 0.04)
  rugShape.closePath()

  const rugGeo = track(
    new ExtrudeGeometry(rugShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.006,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  )
  rugGeo.rotateX(Math.PI / 2)
  {
    const pos = rugGeo.attributes.position
    const uv = rugGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + 0.58) / 1.16, 1 - (pos.getZ(i) + 0.46) / 0.92)
    }
  }
  const rugMap = track(
    textileTexture(512, 416, anisotropy, ctx => {
      ctx.fillStyle = '#F3E9D8'
      ctx.fillRect(0, 0, 512, 416)
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(186,158,126,0.10)'
        ctx.beginPath()
        ctx.arc(((i * 79) % 496) + 8, ((i * 113) % 400) + 8, 6 + (i % 5) * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      // Minimalist dark-brown tufted cartoon bear/puppy ear outline stitched into the cream rug
      ctx.strokeStyle = '#6B5546'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(210, 225, 36, Math.PI * 0.85, Math.PI * 1.92)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(335, 215, 34, Math.PI * 1.12, Math.PI * 0.2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(238, 210)
      ctx.quadraticCurveTo(274, 194, 306, 212)
      ctx.stroke()
      ellipse(ctx, 254, 248, 5, 6.5, '#6B5546')
      ellipse(ctx, 298, 246, 5, 6.5, '#6B5546')
      ellipse(ctx, 276, 266, 10, 7, '#6B5546')
    }),
  )
  const bedsideRug = new Mesh(
    rugGeo,
    finish('#FFFFFF', {
      map: rugMap,
      emissiveMap: rugMap,
      emissive: '#FFF7EA',
      emissiveIntensity: 0.08,
    }),
  )
  bedsideRug.position.set(0.46, 0.019, 1.06)
  bedsideRug.userData.noOutline = true
  bedsideRug.receiveShadow = true
  parent.add(bedsideRug)

  // 7. Pair of cozy pastel-pink Shin-chan plush slippers neatly parked beside the bed
  const slipperFaceMap = track(
    textileTexture(256, 220, anisotropy, ctx => {
      ctx.fillStyle = '#F1B3B8'
      ctx.fillRect(0, 0, 256, 220)
      ctx.save()
      ctx.translate(128, 114)
      ctx.scale(0.8, 0.8)
      ctx.translate(-128, -104)
      paintCharacterFace(ctx, 'shin-chan', false)
      ctx.restore()
    }),
  )
  const slipperPink = finish('#EBA7AE', { emissive: '#FAD4D8', emissiveIntensity: 0.09 })
  const slipperSole = finish('#D78F96')
  const slipperLining = finish('#FAF0E2')
  const slipperVampMat = finish('#FFFFFF', {
    map: slipperFaceMap,
    emissiveMap: slipperFaceMap,
    emissive: '#FAD8DC',
    emissiveIntensity: 0.11,
  })
  const vampGeo = track(new SphereGeometry(1, 28, 20))
  {
    vampGeo.rotateX(-Math.PI / 2)
    const pos = vampGeo.attributes.position
    const uv = vampGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i)
      const y0 = pos.getY(i)
      const z0 = pos.getZ(i)
      const px = x0 * 0.068
      const py = (y0 > 0 ? y0 ** 0.78 : y0 * 0.35) * 0.048
      const pz = z0 * 0.074
      pos.setXYZ(i, px, py, pz)
      uv.setXY(i, x0 * 0.5 + 0.5, 0.5 - z0 * 0.48)
    }
    vampGeo.computeVertexNormals()
  }

  const slippers = group(parent, [1.03, 0, 0.46], -0.46)
  for (const [sx, sz, yaw] of [
    [-0.078, -0.01, 0.06],
    [0.078, 0.015, -0.04],
  ] as const) {
    const shoe = group(slippers, [sx, 0, sz], yaw)
    box(shoe, [0.128, 0.024, 0.258], [0, 0.012, 0], slipperSole, 0.056)
    box(shoe, [0.122, 0.022, 0.246], [0, 0.026, 0], slipperPink, 0.052)
    oval(shoe, [0.046, 0.012, 0.068], [0, 0.036, 0.052], slipperLining)
    mesh(shoe, vampGeo, slipperVampMat, [0, 0.036, -0.032])
  }
}
