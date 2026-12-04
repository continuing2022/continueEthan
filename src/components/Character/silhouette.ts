import type { Point } from '../Stage/geometry'
import type { StageLayout } from '../Stage/geometry'

export function readSilhouette(poster: HTMLImageElement) {
  const mask = document.createElement('canvas')
  mask.width = 96
  mask.height = Math.round(mask.width * poster.naturalHeight / poster.naturalWidth)
  const context = mask.getContext('2d')
  if (!context) return null

  context.drawImage(poster, 0, 0, mask.width, mask.height)
  return context.getImageData(0, 0, mask.width, mask.height)
}

export function isOnCharacter(layout: StageLayout, point: Point | null, mask: ImageData | null) {
  if (!point || !mask) return false
  const x = Math.floor(((point.x - layout.center.x) / layout.characterWidth + 0.5) * mask.width)
  const y = Math.floor(((point.y - layout.center.y) / layout.characterHeight + 0.5) * mask.height)
  return x >= 0 && x < mask.width && y >= 0 && y < mask.height &&
    mask.data[(y * mask.width + x) * 4 + 3] >= 128
}
