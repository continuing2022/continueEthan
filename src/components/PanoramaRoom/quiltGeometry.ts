import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import type { XYZ } from './roomModel'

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

export function quiltPanel(style: 'duvet' | 'cuff') {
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

  if (style === 'duvet') return createQuiltGeometry(80, 64, 0.028, 0.01, 0.04, 0.05, duvetSurface)

  return createQuiltGeometry(76, 22, 0.036, 0.014, 0.04, 0.18, (s, t) => {
    const v = -0.053 + 0.244 * t
    const [x, y, z] = duvetSurface(s, v)
    const [nx, ny, nz] = duvetNormal(s, v)
    const lift = 0.042 + Math.sin(t * Math.PI) * 0.017 + Math.sin(s * 18) * 0.004
    return [x + nx * lift, y + ny * lift, z + nz * lift]
  })
}
