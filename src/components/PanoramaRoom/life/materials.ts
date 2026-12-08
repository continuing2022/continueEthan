import type { RoomFinish } from '../roomToon'
import { roomPalette } from '../roomPalette'

export type LifeMaterials = ReturnType<typeof createLifeMaterials>

export function createLifeMaterials(finish: RoomFinish) {
  return {
    wood: finish(roomPalette.wood),
    brass: finish(roomPalette.brass),
    hardware: finish('#9D9E91'),
    rubber: finish('#302C29'),
    wheel: finish('#EADBC3'),
    skateWood: finish('#D1A576'),
  }
}
