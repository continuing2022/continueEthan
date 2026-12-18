import { Group } from 'three'
import { roomModel, type Track } from '../roomModel'
import type { RoomFinish } from '../roomToon'
import { shadowFurniture } from '../roomShadows'
import { bakeStatic } from './bake'
import { createDoor } from './createDoor'
import { createSkateboard } from './createSkateboard'
import { createLifeMaterials } from './materials'

export function mountLifeProps(track: Track, finish: RoomFinish) {
  const root = new Group()
  const model = roomModel(track, finish)
  const mats = createLifeMaterials(finish)
  const ctx = { track, model, mats, root }
  const door = createDoor(ctx)
  const skate = createSkateboard(ctx)

  bakeStatic(door.frame, track)
  shadowFurniture(root)
  for (const object of [door.hinge, skate]) {
    object.traverse(node => { node.castShadow = false })
  }

  return root
}
