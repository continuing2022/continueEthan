import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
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
import shiroProfiles from './shiroProfile.json'

type Cushion = 'shin-chan' | 'shiro'

const ink = '#2A1D1B'
const peach = '#F9B07E'
const shiroWhite = '#FFFDF8'
const collarBlue = '#42A5E0'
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

// Trace a smoothed closed polar contour from shiroProfile.json using midpoint quadratic curves.
function traceShiroProfile(
  ctx: Pick<CanvasRenderingContext2D, 'moveTo' | 'quadraticCurveTo' | 'closePath'>,
  partIndex: number,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
) {
  const { cx, cy, radii } = shiroProfiles[partIndex]
  const n = radii.length
  const step = partIndex === 0 ? 2 : 1
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < n; i += step) {
    const r =
      (radii[(i - 2 + n) % n] +
        2 * radii[(i - 1 + n) % n] +
        4 * radii[i] +
        2 * radii[(i + 1) % n] +
        radii[(i + 2) % n]) /
      10
    const theta = (i * Math.PI * 2) / n
    xs.push(mapX(cx + r * Math.cos(theta)))
    ys.push(mapY(cy + r * Math.sin(theta)))
  }
  const m = xs.length
  ctx.moveTo((xs[m - 1] + xs[0]) * 0.5, (ys[m - 1] + ys[0]) * 0.5)
  for (let i = 0; i < m; i++) {
    const next = (i + 1) % m
    ctx.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[next]) * 0.5, (ys[i] + ys[next]) * 0.5)
  }
  ctx.closePath()
}

// Trace an outward-scalloped cotton-candy cloud silhouette (for Shiro's fluffy body & tail).
function traceCloudLobes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lobes: number,
  amp: number,
  phase = 0,
) {
  const steps = 64
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < steps; i++) {
    const theta = (i * Math.PI * 2) / steps
    const puff = 1 + amp * Math.abs(Math.sin((lobes * theta) / 2 + phase))
    xs.push(cx + rx * puff * Math.cos(theta))
    ys.push(cy + ry * puff * Math.sin(theta))
  }
  ctx.beginPath()
  ctx.moveTo((xs[steps - 1] + xs[0]) * 0.5, (ys[steps - 1] + ys[0]) * 0.5)
  for (let i = 0; i < steps; i++) {
    const next = (i + 1) % steps
    ctx.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[next]) * 0.5, (ys[i] + ys[next]) * 0.5)
  }
  ctx.closePath()
}

// Paint Shiro's fluffy cloud head, floppy side ears, and peaceful face matching the bed's Shiro cushion.
function paintShiroHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  lineWidth: number,
) {
  const mpX = (x: number) => cx + (x + 18) * scale
  const mpY = (y: number) => cy + (y + 11) * scale

  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // Floppy left & right ears tucked behind the fluffy cheeks (profiles[1] and profiles[2])
  for (const earIdx of [1, 2] as const) {
    ctx.beginPath()
    traceShiroProfile(ctx, earIdx, mpX, mpY)
    ctx.fillStyle = shiroWhite
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = lineWidth * 0.96
    ctx.stroke()
  }

  // Fluffy scalloped cotton-candy cloud head (profiles[0])
  ctx.beginPath()
  traceShiroProfile(ctx, 0, mpX, mpY)
  ctx.fillStyle = shiroWhite
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = lineWidth * 1.08
  ctx.stroke()

  // High, wide-set arched eyebrows matching shiroStitches.png
  ctx.strokeStyle = ink
  ctx.lineWidth = lineWidth * 1.02
  ctx.beginPath()
  ctx.moveTo(mpX(-502), mpY(-46))
  ctx.bezierCurveTo(mpX(-442), mpY(-162), mpX(-364), mpY(-165), mpX(-302), mpY(-82))
  ctx.moveTo(mpX(276), mpY(-80))
  ctx.bezierCurveTo(mpX(336), mpY(-162), mpX(410), mpY(-160), mpX(465), mpY(-66))
  ctx.stroke()

  // Gently wavy closed sleeping/happy eyes
  ctx.lineWidth = lineWidth * 0.98
  ctx.beginPath()
  ctx.moveTo(mpX(-456), mpY(36))
  ctx.bezierCurveTo(mpX(-412), mpY(31), mpX(-376), mpY(15), mpX(-332), mpY(21))
  ctx.moveTo(mpX(294), mpY(26))
  ctx.bezierCurveTo(mpX(336), mpY(23), mpX(378), mpY(33), mpX(432), mpY(35))
  ctx.stroke()

  // Four cute coral-pink diagonal curved blush ticks on each cheek
  ctx.strokeStyle = '#EC7974'
  ctx.lineWidth = lineWidth * 0.82
  const blushStrokes: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [-456, 94, -478, 114, -470, 131],
    [-414, 85, -431, 109, -420, 130],
    [-364, 82, -376, 100, -370, 114],
    [-326, 84, -331, 93, -325, 102],
    [325, 89, 310, 105, 317, 122],
    [371, 92, 353, 110, 357, 128],
    [415, 100, 405, 115, 407, 130],
    [456, 114, 451, 125, 446, 134],
  ]
  ctx.beginPath()
  for (const [x0, y0, x1, y1, x2, y2] of blushStrokes) {
    ctx.moveTo(mpX(x0), mpY(y0))
    ctx.quadraticCurveTo(mpX(x1), mpY(y1), mpX(x2), mpY(y2))
  }
  ctx.stroke()

  // Signature thick dark horizontal peanut/bar mouth with tiny downward center dip
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.moveTo(mpX(-146), mpY(205))
  ctx.bezierCurveTo(mpX(-146), mpY(185), mpX(-106), mpY(184), mpX(-52), mpY(189))
  ctx.bezierCurveTo(mpX(-8), mpY(192), mpX(40), mpY(186), mpX(88), mpY(174))
  ctx.bezierCurveTo(mpX(118), mpY(170), mpX(132), mpY(198), mpX(114), mpY(216))
  ctx.bezierCurveTo(mpX(94), mpY(224), mpX(44), mpY(217), mpX(4), mpY(223))
  ctx.quadraticCurveTo(mpX(-14), mpY(242), mpX(-28), mpY(223))
  ctx.bezierCurveTo(mpX(-72), mpY(221), mpX(-146), mpY(227), mpX(-146), mpY(205))
  ctx.closePath()
  ctx.fill()

  ctx.restore()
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
    // Fluffy cotton-candy Shiro cloud head contour
    path.moveTo(31, 112)
    path.bezierCurveTo(28, 74, 62, 50, 128, 52)
    path.bezierCurveTo(194, 50, 228, 74, 225, 112)
    path.bezierCurveTo(228, 150, 192, 172, 128, 170)
    path.bezierCurveTo(64, 172, 28, 150, 31, 112)
  }
  path.closePath()
}

export function paintCharacterFace(ctx: CanvasRenderingContext2D, character: Cushion, withCollar = true) {
  if (character === 'shiro') {
    ctx.save()
    if (withCollar) {
      ctx.fillStyle = collarBlue
      ctx.strokeStyle = ink
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(76, 154)
      ctx.quadraticCurveTo(128, 166, 180, 154)
      ctx.lineTo(174, 180)
      ctx.quadraticCurveTo(128, 192, 82, 180)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    paintShiroHead(ctx, 128, 110, 0.164, 5.8)
    ctx.restore()
    return
  }

  ctx.save()
  ctx.beginPath()
  traceCushionOutline(ctx, character)
  ctx.fillStyle = peach
  ctx.fill()
  ctx.save()
  ctx.clip()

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

  ctx.restore()
  ctx.beginPath()
  traceCushionOutline(ctx, character)
  ctx.strokeStyle = ink
  ctx.lineWidth = 6.5
  ctx.stroke()
  ctx.restore()
}

// Full-body Shin-chan & Shiro prints for the sunny yellow duvet (red shirt + yellow shorts & cushion-style fluffy Shiro!)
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
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeStyle = ink

    // Fluffy round cotton-ball tail peeking from Shiro's hip
    traceCloudLobes(ctx, 187, 181, 16.5, 15, 6, 0.11, 0.4)
    ctx.fillStyle = shiroWhite
    ctx.fill()
    ctx.lineWidth = 5.4
    ctx.stroke()

    // Plump outward-scalloped cotton-candy cloud body underneath head
    traceCloudLobes(ctx, 128, 175, 57, 37, 9, 0.075, 0.2)
    ctx.fillStyle = shiroWhite
    ctx.fill()
    ctx.lineWidth = 5.8
    ctx.stroke()

    // Classic curved sky-blue Shiro dog collar hugging snugly under the chin
    ctx.beginPath()
    ctx.moveTo(73, 138)
    ctx.quadraticCurveTo(128, 149, 183, 138)
    ctx.lineTo(176, 165)
    ctx.quadraticCurveTo(128, 178, 80, 165)
    ctx.closePath()
    ctx.fillStyle = collarBlue
    ctx.fill()
    ctx.lineWidth = 5.5
    ctx.stroke()

    // Two adorable plump marshmallow front paws resting neatly in front
    ctx.fillStyle = shiroWhite
    ctx.lineWidth = 5.6
    for (const side of [-1, 1] as const) {
      ctx.beginPath()
      ctx.ellipse(128 + side * 26.5, 210, 17.5, 13, -side * 0.14, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }

    // Bed-cushion Shiro head, floppy ears, arched brows, sleeping eyes & blush ticks
    paintShiroHead(ctx, 128, 92, 0.174, 6)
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

  // Sample once and use neighbouring grid points for the two tangents.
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
  const { box, group, mesh } = roomModel(track, finish, true)

  const panel = bedFabrics(parent, track, finish, anisotropy, wake)
  const sheet = track(new RoundedBoxGeometry(1.46, 0.22, 1.71, 2, 0.068))
  const { position, uv } = sheet.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 1.46 + 0.5, 0.5 - position.getZ(i) / 1.71)
  }
  panel('sheet', sheet, null, 'cotton', 1.46, 1.71, [0, 0.282, 0.065])

  const resolution = window.matchMedia('(any-pointer: coarse)').matches || anisotropy < 4 ? 1024 : 2048

  // Work in units of fabric length. The UVs below follow the arc of the folded surface.
  function print(width: number, height: number, style: 'duvet' | 'cuff') {
    const isCuff = style === 'cuff'
    const size = resolution
    const rows = isCuff ? size / 4 : size
    return track(textileTexture(size, rows, anisotropy, ctx => {
      ctx.scale(size / width, rows / height)
      ctx.fillStyle = isCuff ? '#FFC64A' : '#FFBF29'
      ctx.fillRect(0, 0, width, height)
      const cols = isCuff ? 5 : 6
      const lines = isCuff ? 1 : 4
      const dx = width / cols
      const start = isCuff ? 0 : 0.224
      const dy = (height - start) / lines
      for (let row = 0; row < lines; row++) {
        for (let col = 0; col < cols; col++) {
          const id = row * cols + col
          const x = dx * (col + 0.5)
          const y = start + dy * (row + 0.5)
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
      // A doubled binding with a narrow line of contrasting running stitch.
      const hem = 0.025
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#CB7918'
      ctx.lineWidth = hem * 2
      ctx.strokeRect(0, 0, width, height)
      ctx.strokeStyle = '#F49720'
      ctx.lineWidth = hem * 0.65
      ctx.strokeRect(hem * 0.47, hem * 0.47, width - hem * 0.94, height - hem * 0.94)
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#FFEDB0'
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
    const crease = 0.007 * Math.sin(u * 37 + v * 6) * Math.exp(-((v - 0.28) ** 2) * 36)
      + 0.009 * Math.sin(v * 28 + u * 8) * Math.exp(-((u - 0.78) ** 2) * 65)
    const puff = (1 - drape) * (crease +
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

  function cover(style: 'duvet' | 'cuff', sheet: ReturnType<typeof createQuiltGeometry>) {
    const { geometry, width, height } = sheet
    panel(style, track(geometry), print(width, height, style), 'cotton', width, height)
  }
  cover('duvet', createQuiltGeometry(80, 64, 0.028, 0.01, 0.04, 0.05, duvetSurface))

  cover('cuff', createQuiltGeometry(76, 22, 0.036, 0.014, 0.04, 0.18, (s, t) => {
    const v = -0.053 + 0.244 * t
    const [x, y, z] = duvetSurface(s, v)
    const [nx, ny, nz] = duvetNormal(s, v)
    const lift = 0.042 + Math.sin(t * Math.PI) * 0.017 + Math.sin(s * 18) * 0.004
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

  // Hardcover picture books: aim the covers at the room centre. Leave space
  // for the spine and the turned upper corners behind the ledge.
  const pages = finish('#FFF0CA')
  const pageEdge = finish('#CCA66A')
  const editions = [
    { x: -0.493, w: 0.19, h: 0.268, cover: '#CE4B38', field: '#FFA932', title: '夏日' },
    { x: -0.287, w: 0.175, h: 0.241, cover: '#397E73', field: '#98D4D9', title: '远足' },
    { x: 0.111, w: 0.204, h: 0.277, cover: '#4269A5', field: '#36579E', title: '星空' },
  ]
  editions.forEach(({ x, w, h, cover, field, title }, index) => {
    const book = group(parent, [x, 0.803, -0.88], 0.41 + index * 0.03)
    book.rotation.order = 'YXZ'
    book.rotation.x = -0.085
    const cloth = finish(cover)
    box(book, [w - 0.008, h - 0.009, 0.034], [0, h / 2, 0], pages, 0.003)
    for (const z of [-0.02, 0.02]) box(book, [w, h, 0.005], [0, h / 2, z], cloth, 0.002).userData.noOutline = true
    for (const z of [-0.01, -0.004, 0.005, 0.011]) {
      box(book, [w - 0.009, 0.001, 0.0015], [0, h - 0.004, z], pageEdge, 0.0004).userData.noOutline = true
    }
    box(book, [0.018, h, 0.046], [-w / 2 + 0.004, h / 2, 0], cloth, 0.008)
    for (const y of [0.035, h - 0.035]) box(book, [0.019, 0.008, 0.047], [-w / 2 + 0.004, y, 0], pages, 0.003)
    const art = track(textileTexture(512, 704, anisotropy, ctx => {
      ctx.fillStyle = field
      ctx.fillRect(0, 0, 512, 704)
      ctx.fillStyle = '#FFF4CF'
      ctx.fillRect(0, 0, 512, 176)
      ctx.fillStyle = cover
      ctx.textAlign = 'center'
      ctx.font = '900 140px "Microsoft YaHei", sans-serif'
      ctx.fillText(title, 256, 142)
      if (index === 0) {
        // A cut watermelon slice on a sunny yellow cover.
        ellipse(ctx, 253, 420, 177, 174, '#1A7A4F')
        ellipse(ctx, 253, 420, 147, 147, '#FFF4CF')
        ellipse(ctx, 253, 420, 133, 131, '#F04A36')
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * 2 * i / 7
          ellipse(ctx, 253 + Math.sin(a) * 81, 420 + Math.cos(a) * 81, 9, 17, ink, -a)
        }
      } else if (index === 1) {
        ellipse(ctx, 361, 290, 64, 64, '#FFDE73')
        ctx.fillStyle = '#286757'
        ctx.beginPath()
        ctx.moveTo(-54, 649)
        ctx.lineTo(216, 257)
        ctx.lineTo(367, 485)
        ctx.lineTo(434, 397)
        ctx.lineTo(610, 640)
        ctx.fill()
        ctx.fillStyle = '#FFF4CF'
        ctx.beginPath()
        ctx.moveTo(127, 386)
        ctx.lineTo(216, 257)
        ctx.lineTo(297, 379)
        ctx.lineTo(232, 351)
        ctx.lineTo(193, 390)
        ctx.fill()
        ellipse(ctx, 191, 653, 430, 133, '#7DBA59')
      } else {
        ellipse(ctx, 246, 417, 146, 146, '#FFCD56')
        ellipse(ctx, 315, 357, 125, 125, field)
        for (const [sx, sy, size] of [[331, 332, 115], [82, 234, 55], [420, 510, 64], [200, 620, 65]]) {
          paintConfetti(ctx, sx, sy, size, 23)
        }
      }
      ctx.strokeStyle = '#FFEBB8'
      ctx.lineWidth = 8
      ctx.strokeRect(12, 13, 488, 679)
    }))
    const coverGeo = track(new PlaneGeometry(w - 0.022, h - 0.012, 12, 12))
    const pos = coverGeo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const tip = Math.max(0, pos.getX(i) / w + pos.getY(i) / h - 0.73)
      pos.setZ(i, tip * tip * 0.25)
    }
    coverGeo.computeVertexNormals()
    mesh(book, coverGeo, finish('#FFFFFF', { map: art, emissiveMap: art, emissive: '#FFFDFA', emissiveIntensity: 0.22 }), [0.006, h / 2, 0.023])
  })
}
