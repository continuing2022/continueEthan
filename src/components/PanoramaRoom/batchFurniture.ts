import { BufferGeometry, Float32BufferAttribute, FrontSide, InstancedMesh, Mesh, MeshToonMaterial, Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Track } from './roomModel'
import type { RoomFinish } from './roomToon'

// Bake only solid painted parts within a single piece of furniture. Keep each
// item's culling bounds, shadow flags, and original outline thickness.
export function* batchFurniture(root: Object3D, track: Track, finish: RoomFinish) {
  const paint = finish('#FFFFFF', { vertexColors: true })
  const groups: Object3D[] = []
  root.traverse(node => { if (node.userData.staticFurniture) groups.push(node) })
  for (const group of groups) {
    group.updateWorldMatrix(true, true)
    const inverse = group.matrixWorld.clone().invert()
    const buckets = new Map<string, Mesh[]>()
    group.traverse(part => {
      if (!(part instanceof Mesh) || part instanceof InstancedMesh || part.userData.surface ||
        part.userData.interactiveId || part.userData.hitTest || part.children.some(node => node.name !== 'toon-outline')) return
      const mat = part.material
      if (!(mat instanceof MeshToonMaterial) || mat.customProgramCacheKey() !== 'room-toon' ||
        mat.map || mat.transparent || mat.vertexColors || mat.side !== FrontSide ||
        mat.emissive.getHex() !== 0 || mat.userData.lampEmissive) return
      const outline = part.children[0] as Mesh | undefined
      const key = [part.castShadow, part.receiveShadow, (outline?.material as MeshToonMaterial | undefined)?.id].join('/')
      const bucket = buckets.get(key) ?? []
      bucket.push(part)
      buckets.set(key, bucket)
    })
    for (const parts of buckets.values()) {
      if (parts.length < 3) continue
      yield
      const pieces = parts.map(part => {
        // Clone just the attributes being merged. Cloning a RoundedBoxGeometry
        // reconstructs the entire parametric box before copying its attributes.
        const geo = new BufferGeometry()
        geo.setAttribute('position', part.geometry.attributes.position.clone())
        geo.setAttribute('normal', part.geometry.attributes.normal.clone())
        geo.setIndex(part.geometry.index)
        geo.applyMatrix4(inverse.clone().multiply(part.matrixWorld))
        const count = geo.attributes.position.count
        if (!geo.index) geo.setIndex(Array.from({ length: count }, (_, i) => i))
        const rgb = new Float32BufferAttribute(new Float32Array(count * 3), 3)
        const { r, g, b } = (part.material as MeshToonMaterial).color
        for (let i = 0; i < count; i++) rgb.setXYZ(i, r, g, b)
        geo.setAttribute('color', rgb)
        return geo
      })
      const geometry = mergeGeometries(pieces)
      for (const piece of pieces) piece.dispose()
      if (!geometry) continue
      const batch = new Mesh(track(geometry), paint)
      batch.castShadow = parts[0].castShadow
      batch.receiveShadow = parts[0].receiveShadow
      const outline = parts[0].children[0] as Mesh | undefined
      if (outline) {
        const hull = new Mesh(geometry, outline.material)
        hull.name = 'toon-outline'
        batch.add(hull)
      }
      for (const part of parts) part.removeFromParent()
      group.add(batch)
    }
  }
}
