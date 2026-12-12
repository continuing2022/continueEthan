import { DirectionalLight, Mesh, MeshStandardMaterial, MeshToonMaterial, Object3D, PlaneGeometry, Vector3 } from 'three'

export function shadowFurniture(root: Object3D) {
  const size = new Vector3()
  root.traverse(part => {
    if (!(part instanceof Mesh) || !(part.material instanceof MeshToonMaterial || part.material instanceof MeshStandardMaterial)) return
    if (part.geometry instanceof PlaneGeometry) return
    part.receiveShadow = true
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox()
    part.geometry.boundingBox.getSize(size).multiply(part.scale)
    part.castShadow = size.lengthSq() > 0.009
  })
}

export function configureShadow(light: DirectionalLight, size: number, bias: number, normalBias: number) {
  light.castShadow = true
  light.shadow.mapSize.set(size, size)
  light.shadow.bias = bias
  light.shadow.normalBias = normalBias
  light.shadow.autoUpdate = false
  light.shadow.needsUpdate = true
}
