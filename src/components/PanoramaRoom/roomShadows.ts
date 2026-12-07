import {
  DirectionalLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, PointLight, SpotLight, Vector3,
} from 'three'
import type { Track } from './roomModel'
import { createContactShadowTexture } from './textures'

export type PlaceContact = (support: Object3D, width: number, depth: number, x?: number, z?: number) => void

/** Build the contact patches in the same local coordinates as the objects they ground. */
export function contactShadows(track: Track) {
  const patches: Object3D[] = []
  const place: PlaceContact = (support, width, depth, x = 0, z = 0) => {
    const patch = new Object3D()
    patch.rotation.x = -Math.PI / 2
    patch.position.set(x, 0.001, z)
    patch.scale.set(width, depth, 1)
    support.add(patch)
    patches.push(patch)
  }
  function build() {
    const geometry = track(new PlaneGeometry(1, 1))
    const material = track(new MeshBasicMaterial({
      map: track(createContactShadowTexture()), color: '#302624', opacity: 0.36,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    }))
    const batch = track(new InstancedMesh(geometry, material, patches.length))
    patches.forEach((patch, index) => {
      patch.updateWorldMatrix(true, false)
      batch.setMatrixAt(index, patch.matrixWorld)
      patch.removeFromParent()
    })
    batch.computeBoundingSphere()
    batch.renderOrder = 1
    return batch
  }
  return { place, build }
}

export function shadowFurniture(root: Object3D) {
  const size = new Vector3()
  root.traverse(part => {
    if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) return
    // Printed faces and millimetre-sized fittings already borrow the shadow of their housing.
    if (part.geometry instanceof PlaneGeometry || part.material.emissive.getHex() !== 0) return
    part.receiveShadow = true
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox()
    part.geometry.boundingBox.getSize(size).multiply(part.scale)
    part.castShadow = size.lengthSq() > 0.009
  })
}

export function configureShadow(light: DirectionalLight | SpotLight | PointLight, size: number, bias: number, normalBias: number, radius: number) {
  light.castShadow = true
  light.shadow.mapSize.set(size, size)
  light.shadow.bias = bias
  light.shadow.normalBias = normalBias
  light.shadow.radius = radius
  light.shadow.autoUpdate = false
  light.shadow.needsUpdate = true
}
