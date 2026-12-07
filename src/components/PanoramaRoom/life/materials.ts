import { DoubleSide, type MeshStandardMaterial } from 'three'
import { roomModel, type Track } from '../roomModel'
import { createDeskWoodTexture, createFurnitureTextile } from '../textures'
import { lifeTuning } from './params'
import { createBallTexture, createPebbleTexture } from './textures'

export interface LifeMaterials {
  oak: MeshStandardMaterial
  walnut: MeshStandardMaterial
  slab: MeshStandardMaterial
  iron: MeshStandardMaterial
  metal: MeshStandardMaterial
  chrome: MeshStandardMaterial
  steel: MeshStandardMaterial
  rubber: MeshStandardMaterial
  hex: MeshStandardMaterial
  rim: MeshStandardMaterial
  net: MeshStandardMaterial
  wheel: MeshStandardMaterial
  cap: MeshStandardMaterial
  capBrim: MeshStandardMaterial
  canvas: MeshStandardMaterial
  patch: MeshStandardMaterial
  paper: MeshStandardMaterial
  tape: MeshStandardMaterial
  ball: MeshStandardMaterial
  kettle: MeshStandardMaterial
  yoga: MeshStandardMaterial
  towel: MeshStandardMaterial
  cup: MeshStandardMaterial
  shoeTab: MeshStandardMaterial
  skateWood: MeshStandardMaterial
}

export function createLifeMaterials(model: ReturnType<typeof roomModel>, track: Track, anisotropy: number) {
  const { finish } = model
  const { colors } = lifeTuning
  const grain = track(createDeskWoodTexture(anisotropy))
  const linen = track(createFurnitureTextile('linen', anisotropy))
  const seams = track(createBallTexture(anisotropy))
  const pebble = track(createPebbleTexture(anisotropy))
  pebble.repeat.set(6, 3)
  const mats: LifeMaterials = {
    oak: finish('#e4c09a', 0.72, 0.04, { map: grain }),
    walnut: finish(colors.doorFrame, 0.7, 0.05, { map: grain }),
    slab: finish(colors.doorSlab, 0.8, 0.04, { map: grain, emissive: '#000000', emissiveIntensity: 0 }),
    iron: finish(colors.iron, 0.55, 0.28),
    metal: finish(colors.metal, 0.38, 0.62),
    chrome: finish('#e4e7ea', 0.22, 0.9),
    steel: finish('#2b2e33', 0.5, 0.45),
    rubber: finish('#2a272b', 0.92, 0.02),
    hex: finish('#484d57', 0.74, 0.08, { bumpMap: pebble, bumpScale: 0.5 }),
    rim: finish('#e2552a', 0.42, 0.5),
    net: finish('#f7f4ee', 0.9, 0),
    wheel: finish('#f1e4c6', 0.55, 0.02),
    cap: finish('#efe5d2', 0.88, 0.01, { map: linen }),
    capBrim: finish('#c85a38', 0.82, 0.02),
    canvas: finish('#e6dcc6', 0.95, 0.01, { map: linen }),
    patch: finish('#e2552a', 0.8, 0.02),
    paper: finish(colors.paper, 0.92, 0.01),
    tape: finish(colors.tape, 0.62, 0.02, { transparent: true, opacity: 0.82 }),
    ball: finish(colors.ball, 0.7, 0.02, {
      map: seams, bumpMap: pebble, bumpScale: 0.8, emissive: '#000000', emissiveIntensity: 0,
    }),
    kettle: finish('#6f8f7d', 0.55, 0.25),
    yoga: finish('#f4f1ea', 0.9, 0.01),
    towel: finish(colors.towel, 0.96, 0.01, { map: linen, side: DoubleSide }),
    cup: finish(colors.cup, 0.4, 0.06),
    shoeTab: finish(colors.shoeTab, 0.7, 0.04),
    skateWood: finish('#e8c79c', 0.62, 0.04, { map: grain, emissive: '#000000', emissiveIntensity: 0 }),
  }
  return mats
}
