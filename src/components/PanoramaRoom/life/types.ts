import { Group, type Object3D } from 'three'
import type { PlaceContact } from '../roomShadows'
import { roomModel, type Track } from '../roomModel'
import type { LifeMaterials } from './materials'

export interface LifeContext {
  track: Track
  place: PlaceContact
  model: ReturnType<typeof roomModel>
  mats: LifeMaterials
  reduced: boolean
  root: Group
}

export interface LifePart {
  bake: Object3D[]
  noCast: Object3D[]
}
