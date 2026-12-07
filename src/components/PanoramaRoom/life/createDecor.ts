import type { LifeContext, LifePart } from './types'

/**
 * Ambient room accents. Kept minimal so each architectural zone breathes
 * without duplicate cups, floor clutter, or stray wall stickers.
 */
export function createDecor(ctx: LifeContext) {
  const decor = ctx.model.group(ctx.root, [0, 0, 0])
  decor.name = 'life-decor'
  const part: LifePart = { bake: [], noCast: [] }
  return { part }
}
