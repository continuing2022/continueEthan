import { cardList, type CardId } from '../../config/cards'
import { motion } from '../../config/motion'
import { sceneConfig } from '../../config/scene'

export interface Point { x: number; y: number }

export interface CoverRect {
  x: number
  y: number
  width: number
  height: number
}

export interface StageLayout {
  viewport: { width: number; height: number }
  center: Point
  cover: CoverRect
  charFoot: Point
  charCenter: Point
  characterRadius: number
  characterWidth: number
  characterHeight: number
  hitRx: number
  hitRy: number
  bridge: number
  compact: boolean
  cardWidth: number
  cardHeight: number
  offsets: Record<CardId, Point>
}

export interface Region { inside: boolean; card: CardId | null }

const config = motion.layout
export const outside: Region = { inside: false, card: null }

export function computeCoverRect(viewportWidth: number, viewportHeight: number): CoverRect {
  const overscan = 1 + 2 * sceneConfig.overscanMargin
  const baseScale = Math.max(viewportWidth / sceneConfig.roomAspect, viewportHeight)
  const height = baseScale * overscan
  const width = height * sceneConfig.roomAspect
  return {
    x: (viewportWidth - width) / 2,
    y: (viewportHeight - height) / 2,
    width,
    height,
  }
}

export function stageLayout(): StageLayout {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const probes = Array.from(document.querySelectorAll('.stage-metrics > i'))
  const [spacing, , hit] = probes.map((element) => element.getBoundingClientRect())
  const compact = vw <= config.compactAt
  const cover = computeCoverRect(vw, vh)

  // Character size scales strictly with covered room height so he never resizes relative to the sofa/rug.
  const characterWidth = cover.height * sceneConfig.charHeightScale
  const characterHeight = characterWidth * 1.25

  // Foot-bottom center anchored in normalized room image coordinates.
  const charFoot: Point = {
    x: cover.x + sceneConfig.charAnchor.x * cover.width,
    y: cover.y + sceneConfig.charAnchor.y * cover.height,
  }

  // Geometric center of the 4:5 character frame when foot-bottom is at charFoot.
  const charCenter: Point = {
    x: charFoot.x,
    y: charFoot.y - characterHeight * (sceneConfig.charFootInFrame - 0.5),
  }

  const offsets = {} as StageLayout['offsets']
  for (const card of cardList) {
    offsets[card.id] = {
      x: (spacing?.width ?? Math.min(vw * 0.27, 340)) * card.quadrant[0],
      y: (spacing?.height ?? Math.min(vh * 0.25, 210)) * card.quadrant[1],
    }
  }

  return {
    viewport: { width: vw, height: vh },
    center: { x: vw / 2, y: vh / 2 },
    cover,
    charFoot,
    charCenter,
    characterRadius: characterWidth * 0.85,
    characterWidth,
    characterHeight,
    hitRx: characterWidth * 0.44,
    hitRy: characterHeight * 0.50,
    bridge: compact ? config.bridgeCompact : config.bridgeDesktop,
    compact,
    cardWidth: hit?.width ?? 180,
    cardHeight: hit?.height ?? 110,
    offsets,
  }
}

export function distanceToSegment(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const squared = dx * dx + dy * dy
  const t = squared ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / squared)) : 0
  return Math.hypot(point.x - start.x - dx * t, point.y - start.y - dy * t)
}
