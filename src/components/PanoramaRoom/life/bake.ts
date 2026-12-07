import { Matrix4, Mesh, InstancedMesh, type BufferGeometry, type Material, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Track } from '../roomModel'

/** Merge static meshes that share a material. Animated and instanced meshes stay put. */
export function bakeStatic(root: Object3D, track: Track) {
  root.updateWorldMatrix(true, true)
  const inv = new Matrix4().copy(root.matrixWorld).invert()
  const buckets = new Map<Material, Array<{ mesh: Mesh; geo: BufferGeometry }>>()

  root.traverse(obj => {
    if (!(obj instanceof Mesh) || obj instanceof InstancedMesh) return
    if (obj.userData.noBake || Array.isArray(obj.material)) return
    const geo = obj.geometry.clone()
    obj.updateWorldMatrix(true, false)
    geo.applyMatrix4(obj.matrixWorld)
    geo.applyMatrix4(inv)
    const list = buckets.get(obj.material) ?? []
    list.push({ mesh: obj, geo })
    buckets.set(obj.material, list)
  })

  for (const [material, entries] of buckets) {
    if (entries.length < 2 || !sameLayout(entries.map(entry => entry.geo))) {
      entries.forEach(entry => entry.geo.dispose())
      continue
    }
    const merged = mergeGeometries(entries.map(entry => entry.geo), false)
    entries.forEach(entry => entry.geo.dispose())
    if (!merged) continue
    entries.forEach(entry => entry.mesh.removeFromParent())
    const mesh = new Mesh(track(merged), material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    root.add(mesh)
  }
}

function sameLayout(geometries: BufferGeometry[]) {
  const first = geometries[0]
  const names = Object.keys(first.attributes).sort().join('|')
  const indexed = first.index !== null
  return geometries.every(geo => (geo.index !== null) === indexed && Object.keys(geo.attributes).sort().join('|') === names)
}
