import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, Mesh, RepeatWrapping, TubeGeometry, Vector3,
  type Object3D, type Texture,
} from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import type { RoomFinish } from './roomToon'
import { roomPalette } from './roomPalette'
import { fibres } from './textilePatterns'

type Pad = 'seat' | 'back' | 'arm' | 'cap' | 'base'

// Each cushion occupies one tile below the rug in the AO atlas. Keep texture seams
// on cube edges, but share the geometric normals across those edges.
function cushion(type: Pad, size: XYZ, radius: number, tile: number, centerX: number) {
  const [w, h, d] = size
  const geo = new BoxGeometry(2, 2, 2, type === 'base' ? 14 : 10, type === 'back' ? 16 : 6, type === 'seat' ? 18 : 10)
  const { position, uv, normal } = geo.attributes
  const lightUV = uv.clone()
  const tint = normal.clone()
  const inner = new Vector3(w / 2 - radius, h / 2 - radius, d / 2 - radius)
  const lower = inner.clone().negate()
  const point = new Vector3()
  const nearest = new Vector3()
  const shared = new Map<string, number[]>()
  // More samples at the turned edges of the fabric.
  const spread = (v: number) => 0.62 * v + 0.38 * Math.sin(v * Math.PI / 2)
  for (let i = 0; i < position.count; i++) {
    const x = spread(position.getX(i)), y = spread(position.getY(i)), z = spread(position.getZ(i))
    point.set(x * w / 2, y * h / 2, z * d / 2)
    nearest.copy(point).clamp(lower, inner)
    point.sub(nearest).setLength(radius).add(nearest)
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i)
    const face = nx ? (nx > 0 ? 0 : 1) : ny ? (ny > 0 ? 2 : 3) : (nz > 0 ? 4 : 5)
    const u = 0.5 + 0.5 * spread(2 * uv.getX(i) - 1)
    const v = 0.5 + 0.5 * spread(2 * uv.getY(i) - 1)
    lightUV.setXY(i, (tile % 6 * 168 + face % 3 * 56 + 4 + u * 48) / 1024,
      1 - (408 + Math.floor(tile / 6) * 204 + Math.floor(face / 3) * 102 + 4 + (1 - v) * 94) / 1024)
    uv.setXY(i, u * (nx ? d : w), v * (ny ? d : h))

    if (type === 'seat' && y > 0) {
      const px = point.x + centerX
      const pz = point.z + 0.09
      const load = Math.exp(-(((px + 0.54) / 0.156) ** 2 + ((pz - 0.1) / 0.15) ** 2))
        + Math.exp(-(((px - 0.51) / 0.156) ** 2 + ((pz - 0.1) / 0.15) ** 2))
      const seam = Math.exp(-((z / 0.088) ** 2))
      point.y += y * (0.018 * (1 - x * x) * (1 - z * z) - 0.012 * load - 0.012 * seam)
    } else if (type === 'back' && z > 0) {
      const tuck = Math.exp(-((y / 0.12) ** 2))
      const tuft = Math.exp(-((x / 0.27) ** 2)) * tuck
      point.z += z * (0.021 * (1 - x * x) * (1 - y * y) - 0.018 * tuck - 0.026 * tuft)
    } else if (type === 'cap' && y > 0) {
      point.y += 0.012 * y * (1 - x * x) * (1 - z * z)
    }
    // Narrow valleys retain the original two-row cushion rhythm.
    const groove = type === 'seat' && y > 0 ? Math.exp(-((z / 0.085) ** 2)) * y :
      type === 'back' && z > 0 ? Math.exp(-((y / 0.092) ** 2)) * z : 0
    const value = 1 - 0.24 * groove
    tint.setXYZ(i, value, value, value)
    position.setXYZ(i, point.x, point.y, point.z)
    if (Number(Math.abs(x) === 1) + Number(Math.abs(y) === 1) + Number(Math.abs(z) === 1) >= 2) {
      const key = [x, y, z].map(t => Math.round(t * 10000)).join(',')
      const vertices = shared.get(key) ?? []
      vertices.push(i)
      shared.set(key, vertices)
    }
  }
  geo.setAttribute('uv1', lightUV)
  geo.setAttribute('color', tint)
  geo.computeVertexNormals()
  for (const vertices of shared.values()) {
    if (vertices.length === 1) continue
    point.set(0, 0, 0)
    for (const i of vertices) point.add(nearest.fromBufferAttribute(normal, i))
    point.normalize()
    for (const i of vertices) normal.setXYZ(i, point.x, point.y, point.z)
  }
  return geo
}

export function createSofa(parent: Object3D, track: Track, finish: RoomFinish, aoMap: Texture, anisotropy: number) {
  const { group, mesh, cylinder, oval } = roomModel(track, finish)
  const sofa = group(parent, [0, 0, -3.13])
  sofa.name = 'lounge-sofa'
  const weave = track(new CanvasTexture(fibres('cotton')))
  weave.wrapS = weave.wrapT = RepeatWrapping
  weave.repeat.set(4, 4)
  weave.anisotropy = anisotropy
  const cloth = (color: string) => finish.fabric({
    color, vertexColors: true, aoMap, aoMapIntensity: 0.9, roughness: 0.91, bumpMap: weave, bumpScale: 0.24,
  })
  const green = cloth(roomPalette.sofa)
  const shade = cloth(roomPalette.sofaShade)
  const trim = finish('#76B368')
  const button = finish('#377742')
  const wood = finish('#A46840')
  function pad(type: Pad, tile: number, dimensions: XYZ, pos: XYZ, radius: number) {
    const geo = track(cushion(type, dimensions, radius, tile, pos[0]))
    const part = mesh(sofa, geo, type === 'base' ? shade : green, pos)
    part.name = 'sofa-' + type + '-' + tile
    part.userData.loungeAO = true
    part.userData.fineInk = true
    return part
  }
  // Welting runs along a rounded rectangle in the front or top plane.
  function piping(host: Mesh, width: number, height: number, r: number, offset: number, top = false) {
    const points: Vector3[] = []
    for (let k = 0; k < 4; k++) {
      const cx = (k === 0 || k === 3 ? 1 : -1) * (width / 2 - r)
      const cy = (k < 2 ? 1 : -1) * (height / 2 - r)
      for (let j = 0; j <= 6; j++) {
        const a = (k + j / 6) * Math.PI / 2
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a)
        points.push(top ? new Vector3(x, offset, y) : new Vector3(x, y, offset))
      }
    }
    const curve = new CatmullRomCurve3(points, true)
    const cord = mesh(host, track(new TubeGeometry(curve, 72, 0.0036, 4, true)), trim, [0, 0, 0])
    cord.userData.noOutline = true
  }
  pad('base', 16, [2.62, 0.145, 0.94], [0, 0.148, 0], 0.052)
  pad('base', 17, [2.04, 0.62, 0.16], [0, 0.52, -0.39], 0.06)
  for (const x of [-1.2, 1.2]) for (const z of [-0.36, 0.36]) {
    const footY = z > 0 ? 0.012 : 0
    cylinder(sofa, 0.052, 0.041, 0.09 - footY, [x, (0.09 + footY) / 2, z], wood)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.34
    const seat = pad('seat', i, [0.337, 0.17, 0.68], [x, 0.303, 0.09], 0.055)
    piping(seat, 0.309, 0.652, 0.044, 0.066, true)
    const back = pad('back', i + 6, [0.338, 0.49, 0.204], [x, 0.62, -0.285], 0.061)
    back.rotation.x = -0.1
    piping(back, 0.306, 0.458, 0.05, 0.083)
    oval(back, [0.019, 0.019, 0.009], [0, 0, 0.085], button).userData.noOutline = true
  }
  for (const side of [-1, 1]) {
    pad('arm', side < 0 ? 12 : 13, [0.29, 0.545, 0.94], [side * 1.165, 0.355, 0], 0.097)
    const cap = pad('cap', side < 0 ? 14 : 15, [0.3, 0.16, 0.94], [side * 1.165, 0.61, 0], 0.076)
    piping(cap, 0.297, 0.937, 0.077, 0.02, true)
  }
  return sofa
}
