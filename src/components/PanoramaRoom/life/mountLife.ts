import { Group, Mesh, Object3D } from 'three'
import { roomModel, type Track } from '../roomModel'
import { shadowFurniture, type PlaceContact } from '../roomShadows'
import { bakeStatic } from './bake'
import { createBasketball } from './createBasketball'
import { createDecor } from './createDecor'
import { createDoor } from './createDoor'
import { createFitness } from './createFitness'
import { createSkateWall } from './createSkateWall'
import { createLifeMaterials } from './materials'
import type { LifePropId } from './params'

export interface LifeInteractive {
  object: Object3D
  id: LifePropId
  label: string
}

export function mountLifeProps(options: {
  track: Track
  placeContact: PlaceContact
  anisotropy: number
  reducedMotion: boolean
}) {
  const { track, placeContact, anisotropy, reducedMotion } = options
  const root = new Group()
  root.name = 'life-props'
  const model = roomModel(track)
  const mats = createLifeMaterials(model, track, anisotropy)
  const ctx = { track, place: placeContact, model, mats, reduced: reducedMotion, root }
  const door = createDoor(ctx)
  const ball = createBasketball(ctx)
  const skate = createSkateWall(ctx)
  const fitness = createFitness(ctx)
  const decor = createDecor(ctx)

  for (const part of [door.part, ball.part, skate.part, fitness.part, decor.part]) {
    for (const group of part.bake) bakeStatic(group, track)
  }
  shadowFurniture(root)
  for (const part of [door.part, ball.part, skate.part, fitness.part, decor.part]) {
    for (const obj of part.noCast) silence(obj)
  }

  const interactives: LifeInteractive[] = [
    { object: door.root, id: 'door', label: '出门逛逛' },
    ...ball.click.map(object => ({ object, id: 'basketball' as const, label: '投一个篮' })),
    { object: skate.root, id: 'skate', label: '滑一下' },
  ]

  let busy = false
  return {
    root,
    interactives,
    setHover(id: string | null) {
      door.setHover(id === 'door')
      ball.setHover(id === 'basketball')
      skate.setHover(id === 'skate')
    },
    setAmbience: door.setAmbience.bind(door),
    toggleDoor: door.toggle.bind(door),
    shootBasketball: ball.shoot.bind(ball),
    rollSkate: skate.roll.bind(skate),
    consumingMotion: () => busy,
    tick(dt: number, elapsed: number) {
      busy = door.tick(dt, elapsed) || ball.tick(dt) || skate.tick(dt)
      return busy
    },
  }
}

function silence(obj: Object3D) {
  obj.traverse(node => {
    if (node instanceof Mesh) node.castShadow = false
  })
}
