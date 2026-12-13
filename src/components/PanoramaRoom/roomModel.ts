import {
  BufferGeometry, CylinderGeometry, Group, Mesh, type Material, MeshToonMaterial, Object3D, SphereGeometry,
  Vector3,
} from 'three'
import type { RoomFinish } from './roomToon'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type Track = <T extends { dispose(): void }>(resource: T) => T
export type XYZ = [number, number, number]

export interface WindowRect {
  x: number
  zMin: number
  zMax: number
  yMin: number
  yMax: number
}

type Finish = MeshToonMaterial

export function roomModel(track: Track, finish: RoomFinish, compactDetails = false) {
  const unitSphere = track(new SphereGeometry(1, 24, 16))
  const detailSphere = track(new SphereGeometry(1, 12, 8))

  function group(parent: Object3D, position: XYZ, yaw = 0) {
    const assembly = new Group()
    assembly.position.set(...position)
    assembly.rotation.y = yaw
    parent.add(assembly)
    return assembly
  }
  function mesh<G extends BufferGeometry, M extends Material>(parent: Object3D, geometry: G, material: M, position: XYZ) {
    const part = new Mesh(geometry, material)
    part.position.set(...position)
    parent.add(part)
    return part
  }
  const boxes = new Map<string, RoundedBoxGeometry>()
  function rounded(dimensions: XYZ, radius: number) {
    const key = [...dimensions, radius].join('/')
    let geo = boxes.get(key)
    if (!geo) {
      geo = track(new RoundedBoxGeometry(...dimensions, compactDetails && Math.max(...dimensions) < 0.17 ? 1 : 2, radius))
      boxes.set(key, geo)
    }
    return geo
  }
  function box(parent: Object3D, dimensions: XYZ, position: XYZ, material: Finish, radius = 0.008) {
    return mesh(parent, rounded(dimensions, radius), material, position)
  }
  const cylinders = new Map<string, CylinderGeometry>()
  function cylinder(parent: Object3D, top: number, bottom: number, height: number, position: XYZ, material: Finish) {
    const key = [top, bottom, height].join('/')
    let geometry = cylinders.get(key)
    if (!geometry) {
      geometry = track(new CylinderGeometry(top, bottom, height, compactDetails && Math.max(top, bottom) < 0.03 ? 12 : 24))
      cylinders.set(key, geometry)
    }
    return mesh(parent, geometry, material, position)
  }
  function rod(parent: Object3D, start: XYZ, end: XYZ, radius: number, material: Finish) {
    const a = new Vector3(...start)
    const b = new Vector3(...end)
    const part = cylinder(parent, radius, radius, a.distanceTo(b), [0, 0, 0], material)
    part.position.addVectors(a, b).multiplyScalar(0.5)
    part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
    return part
  }
  function oval<M extends Material>(parent: Object3D, radii: XYZ, position: XYZ, material: M) {
    const part = mesh(parent, compactDetails && Math.max(...radii) < 0.045 ? detailSphere : unitSphere, material, position)
    part.scale.set(...radii)
    return part
  }
  return { finish, group, mesh, rounded, box, cylinder, rod, oval }
}
