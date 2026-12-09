export const roomPalette = {
  wall: '#F7F2E8',
  baseboard: '#E2D2BC',
  floor: '#E4C196',
  wood: '#9A6A44',
  upholstery: '#2F6B63',
  sofa: '#58AE95',
  sofaShade: '#469A82',
  highlight: '#E0693C',
  sun: '#FFF0D2',
  sky: '#A8CBEA',
  brass: '#B89555',
  paper: '#FFFFFF',
  ink: '#4B3F45',
} as const

export const readingSeat = [-2.81, 0, 2.32] as const
export const readingLamp = [readingSeat[0] - 0.55, 0, readingSeat[2] - 0.25] as const

export const experienceProjection = {
  center: [0, 1.99, 3.784],
  width: 1020,
  height: 430,
  scale: 0.003,
} as const
