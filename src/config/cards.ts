import type { Direction } from '../components/Character/assets'

export type CardId = 'projects' | 'experience' | 'notes' | 'resume'

interface CardDefinition {
  id: CardId
  title: string
  caption: string
  direction: Direction
  quadrant: readonly [number, number]
  angle: number
}

export const cards = {
  projects: { id: 'projects', title: '项目', caption: '做过的东西，慢慢翻', direction: 'up_left', quadrant: [-1, -1], angle: -3 },
  experience: { id: 'experience', title: '经历', caption: '走过的路和待过的地方', direction: 'up_right', quadrant: [1, -1], angle: 2.5 },
  notes: { id: 'notes', title: '笔记', caption: '随手记下的想法', direction: 'down_left', quadrant: [-1, 1], angle: 2 },
  resume: { id: 'resume', title: '简历', caption: '一页纸，看完整个人', direction: 'down_right', quadrant: [1, 1], angle: -2.5 },
} satisfies Record<CardId, CardDefinition>

export const cardList: CardDefinition[] = Object.values(cards)
