export const roomPalette = {
  wall: '#FBE9A8',
  wallpaperDot: '#F2CF68',
  baseboard: '#F3CB93',
  floor: '#EBC08C',
  wood: '#9A6A44',
  upholstery: '#2F6B63',
  sofa: '#4A9A5A',
  sofaShade: '#3D7F49',
  highlight: '#E0693C',
  sun: '#FFF0D2',
  sky: '#A8CBEA',
  brass: '#B89555',
  paper: '#FFFFFF',
  ink: '#3A2618',
} as const

export const readingSeat = [-2.81, 0.028, 2.32] as const
export const readingLamp = [readingSeat[0] - 0.45, readingSeat[1], readingSeat[2] - 0.36] as const
export const shiroSeat = [readingSeat[0] + 0.53, readingSeat[1], readingSeat[2] + 0.54] as const

export const experienceWallLayout = {
  center: [-3.776, 1.53, -0.80],
  compactZ: -0.04,
  scale: 0.00315,
} as const

export const projectProjection = {
  center: [0, 1.98, 3.784],
  width: 1260,
  height: 610,
  scale: 0.00315,
} as const
