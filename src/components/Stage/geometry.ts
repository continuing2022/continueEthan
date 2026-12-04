import { cardList, type CardId } from '../../config/cards'
import { motion } from '../../config/motion'
export interface Point { x: number; y: number }

export interface StageLayout {
  center: Point
  characterRadius: number
  characterWidth: number
  characterHeight: number
  bridge: number
  compact: boolean
  cardWidth: number
  cardHeight: number
  offsets: Record<CardId, Point>
}

export interface Region { inside: boolean; card: CardId | null }

const config = motion.layout
export const outside: Region = { inside: false, card: null }

export function stageLayout(): StageLayout {
  const probes = Array.from(document.querySelectorAll('.stage-metrics > i'))
  const [spacing, orbit, hit, character] = probes.map((element) => element.getBoundingClientRect())
  const compact = window.innerWidth <= config.compactAt
  const offsets = {} as StageLayout['offsets']
  for (const card of cardList) {
    offsets[card.id] = { x: spacing.width * card.quadrant[0], y: spacing.height * card.quadrant[1] }
  }
  return {
    center: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    characterRadius: orbit.width / 2,
    characterWidth: character.width,
    characterHeight: character.height,
    bridge: compact ? config.bridgeCompact : config.bridgeDesktop,
    compact,
    cardWidth: hit.width,
    cardHeight: hit.height,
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

