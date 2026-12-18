import type { Group } from 'three'
import { roomModel, type Track } from '../roomModel'
import type { LifeMaterials } from './materials'

export interface LifeContext {
  track: Track
  model: ReturnType<typeof roomModel>
  mats: LifeMaterials
  root: Group
}
