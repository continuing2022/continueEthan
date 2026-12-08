import type { CardId } from './cards'

export type TimePeriod = 'morning' | 'afternoon' | 'night'
export type LightingMode = 'auto' | TimePeriod

export interface RoomZone {
  id: CardId
  label: string
  shortLabel: string
  bearing: 'N' | 'E' | 'S' | 'W'
  yaw: number
  pitch: number
  hint: string
}

export const roomZones: readonly RoomZone[] = [
  {
    id: 'projects',
    label: '项目画廊',
    shortLabel: '项目画廊',
    bearing: 'N',
    yaw: 0,
    pitch: -11,
    hint: '北墙纸卡 · 三个项目预览',
  },
  {
    id: 'resume',
    label: '书桌简历',
    shortLabel: '书桌简历',
    bearing: 'E',
    yaw: 90,
    pitch: -5.5,
    hint: '窗畔书桌 · 简历与技术栈',
  },
  {
    id: 'experience',
    label: '经历墙',
    shortLabel: '经历墙',
    bearing: 'S',
    yaw: 180,
    pitch: -3.5,
    hint: '南墙投影 · 实习与工作经历',
  },
  {
    id: 'notes',
    label: '笔记角',
    shortLabel: '笔记角',
    bearing: 'W',
    yaw: -94,
    pitch: -5.5,
    hint: '西墙阅读角 · 开发手记与陪伴小人',
  },
] as const

export interface LightingTheme {
  id: TimePeriod
  label: string
  timeRange: string
  badgeIcon: 'sunrise' | 'sun' | 'moon'
  ambientColor: string
  ambientIntensity: number
  skyColor: string
  sunColor: string
  sunIntensity: number
  sunPosition: readonly [number, number, number]
  sunTarget: readonly [number, number, number]
  groundColor: string
  fillIntensity: number
  toonLightColor: string
  toonShadeColor: string
  rayColor: string
  rayOpacity: number
  readingIntensity: number
  accentLampIntensity: number
  dustColor: string
  dustOpacity: number
}

export const lightingThemes: Record<TimePeriod, LightingTheme> = {
  morning: {
    id: 'morning',
    label: '清晨晨光',
    timeRange: '05:30 – 11:29',
    badgeIcon: 'sunrise',
    ambientColor: '#F3F6FC',
    ambientIntensity: 1.52,
    skyColor: '#A8CEEE',
    sunColor: '#FFF3DA',
    sunIntensity: 1.58,
    sunPosition: [5.3, 2.98, -0.2],
    sunTarget: [-1.15, 0.04, 0.4],
    groundColor: '#E6D6C0',
    fillIntensity: 1.4,
    toonLightColor: '#FFF3D4',
    toonShadeColor: '#7E9CCB',
    rayColor: '#FFF6E2',
    rayOpacity: 0.17,
    readingIntensity: 0.26,
    accentLampIntensity: 0.18,
    dustColor: '#FFFFFF',
    dustOpacity: 0.36,
  },
  afternoon: {
    id: 'afternoon',
    label: '午后夕照',
    timeRange: '11:30 – 17:59',
    badgeIcon: 'sun',
    ambientColor: '#DFC5BA',
    ambientIntensity: 1.04,
    skyColor: '#9892C4',
    sunColor: '#FFA955',
    sunIntensity: 2.72,
    sunPosition: [6.2, 2.14, -0.38],
    sunTarget: [-2.2, 0.16, 0.68],
    groundColor: '#E29B67',
    fillIntensity: 1.1,
    toonLightColor: '#FFC67A',
    toonShadeColor: '#7A7BA8',
    rayColor: '#FFB75E',
    rayOpacity: 0.28,
    readingIntensity: 1.35,
    accentLampIntensity: 1.25,
    dustColor: '#FFDEA6',
    dustOpacity: 0.54,
  },
  night: {
    id: 'night',
    label: '夜晚暖灯',
    timeRange: '18:00 – 05:29',
    badgeIcon: 'moon',
    ambientColor: '#96A4CA',
    ambientIntensity: 0.46,
    skyColor: '#58699B',
    sunColor: '#8AA2D8',
    sunIntensity: 0.08,
    sunPosition: [5.2, 3.05, -0.16],
    sunTarget: [-1.2, 0.02, 0.44],
    groundColor: '#5E6A8E',
    fillIntensity: 0.58,
    toonLightColor: '#FFE3B3',
    toonShadeColor: '#5D6C9A',
    rayColor: '#AEC4F0',
    rayOpacity: 0.02,
    readingIntensity: 3.4,
    accentLampIntensity: 2.45,
    dustColor: '#FFE8C2',
    dustOpacity: 0.25,
  },
}

export function detectTimePeriod(date = new Date()): TimePeriod {
  const minutes = date.getHours() * 60 + date.getMinutes()
  if (minutes >= 330 && minutes < 690) return 'morning'   // 05:30 - 11:29
  if (minutes >= 690 && minutes < 1080) return 'afternoon' // 11:30 - 17:59
  return 'night'                                           // 18:00 - 05:29
}
