import { Group } from 'three'
import { roomModel, type Track } from '../roomModel'
import type { RoomFinish } from '../roomToon'
import { shadowFurniture } from '../roomShadows'
import { bakeStatic } from './bake'
import { createDoor } from './createDoor'
import { createSkateboard } from './createSkateboard'
import { createLifeMaterials } from './materials'

export function mountLifeProps(
  track: Track,
  finish: RoomFinish,
  reduced: boolean,
) {
  const root = new Group()
  const model = roomModel(track, finish)
  const mats = createLifeMaterials(finish)
  const ctx = { track, model, mats, reduced, root }
  const door = createDoor(ctx)
  const skate = createSkateboard(ctx)

  for (const group of door.part.bake) bakeStatic(group, track)
  shadowFurniture(root)
  for (const part of [door.part, skate.part]) {
    for (const object of part.noCast) object.traverse(node => { node.castShadow = false })
  }

  return {
    root,
    door: door.root,
    skate: skate.root,
    toggleDoor: door.toggle,
    rollSkate: skate.roll,
    tick(dt: number) {
      const doorMoving = door.tick(dt)
      const skateMoving = skate.tick(dt)
      return doorMoving || skateMoving
    },
  }
}
