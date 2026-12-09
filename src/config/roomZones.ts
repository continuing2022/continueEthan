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
    pitch: -5.2,
    hint: '北墙纸卡 · 三个项目预览',
  },
  {
    id: 'resume',
    label: '书桌简历',
    shortLabel: '书桌简历',
    bearing: 'E',
    yaw: 90,
    pitch: -5.5,
    hint: '窗畔书桌 · 项目与一页简历',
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
    yaw: -97,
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
  windowBounceColor: string
  windowBounceIntensity: number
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
    ambientColor: '#E9F0FA',
    ambientIntensity: 0.96,
    skyColor: '#9AC6EC',
    sunColor: '#FFF3DA',
    sunIntensity: 1.92,
    sunPosition: [5.3, 2.98, -0.2],
    sunTarget: [-1.15, 0.04, 0.4],
    groundColor: '#E3D1B8',
    fillIntensity: 0.92,
    windowBounceColor: '#FFF6E6',
    windowBounceIntensity: 1.95,
    toonLightColor: '#FFF5DB',
    toonShadeColor: '#8CA6D1',
    rayColor: '#FFF6E2',
    rayOpacity: 0.17,
    readingIntensity: 0.22,
    accentLampIntensity: 0.18,
    dustColor: '#FFFFFF',
    dustOpacity: 0.36,
  },
  afternoon: {
    id: 'afternoon',
    label: '午后夕照',
    timeRange: '11:30 – 17:59',
    badgeIcon: 'sun',
    ambientColor: '#E4C2AE',
    ambientIntensity: 0.92,
    skyColor: '#A894C2',
    sunColor: '#FFA955',
    sunIntensity: 2.85,
    sunPosition: [6.2, 2.14, -0.38],
    sunTarget: [-2.2, 0.16, 0.68],
    groundColor: '#E49F6B',
    fillIntensity: 0.98,
    windowBounceColor: '#FFCF94',
    windowBounceIntensity: 2.45,
    toonLightColor: '#FFC980',
    toonShadeColor: '#9187B2',
    rayColor: '#FFB75E',
    rayOpacity: 0.28,
    readingIntensity: 1.15,
    accentLampIntensity: 1.15,
    dustColor: '#FFDEA6',
    dustOpacity: 0.54,
  },
  night: {
    id: 'night',
    label: '夜晚暖灯',
    timeRange: '18:00 – 05:29',
    badgeIcon: 'moon',
    ambientColor: '#4A5D92',
    ambientIntensity: 0.31,
    skyColor: '#314272',
    sunColor: '#6D8EDB',
    sunIntensity: 0.16,
    sunPosition: [5.2, 3.05, -0.16],
    sunTarget: [-1.2, 0.02, 0.44],
    groundColor: '#3A334E',
    fillIntensity: 0.35,
    windowBounceColor: '#5B76B8',
    windowBounceIntensity: 0.22,
    toonLightColor: '#FFE0A6',
    toonShadeColor: '#29355B',
    rayColor: '#AEC4F0',
    rayOpacity: 0.02,
    readingIntensity: 5.2,
    accentLampIntensity: 4.1,
    dustColor: '#FFE8C2',
    dustOpacity: 0.22,
  },
}

export function detectTimePeriod(date = new Date()): TimePeriod {
  const minutes = date.getHours() * 60 + date.getMinutes()
  if (minutes >= 330 && minutes < 690) return 'morning'   // 05:30 - 11:29
  if (minutes >= 690 && minutes < 1080) return 'afternoon' // 11:30 - 17:59
  return 'night'                                           // 18:00 - 05:29
}
