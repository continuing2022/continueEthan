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
    pitch: 1.5,
    hint: '正墙相框 · 真实项目主页缩略交互',
  },
  {
    id: 'resume',
    label: '书桌简历',
    shortLabel: '书桌简历',
    bearing: 'E',
    yaw: 90,
    pitch: -1.5,
    hint: '窗畔书桌 · 个人简历与工作台小物件',
  },
  {
    id: 'experience',
    label: '经历墙',
    shortLabel: '经历墙',
    bearing: 'S',
    yaw: 180,
    pitch: 1.2,
    hint: '背面软木墙 · 实习与工作履历时间线',
  },
  {
    id: 'notes',
    label: '笔记角',
    shortLabel: '笔记角',
    bearing: 'W',
    yaw: -90,
    pitch: 0.5,
    hint: '左侧阅读角 · 书架手账与陪伴小人',
  },
] as const

export interface LightingTheme {
  id: TimePeriod
  label: string
  timeRange: string
  badgeIcon: 'sunrise' | 'sun' | 'moon'
  wallTint: string
  floorTint: string
  ceilingTint: string
  ambientColor: string
  ambientIntensity: number
  sunColor: string
  sunIntensity: number
  sunPosition: readonly [number, number, number]
  fillColor: string
  fillIntensity: number
  lampIntensity: number
  lampGlowOpacity: number
  blindStripeOpacity: number
  blindStripeColor: string
  dustColor: string
  dustOpacity: number
  uiGlassBg: string
  uiInk: string
}

export const lightingThemes: Record<TimePeriod, LightingTheme> = {
  morning: {
    id: 'morning',
    label: '清晨晨光',
    timeRange: '05:30 – 11:29',
    badgeIcon: 'sunrise',
    wallTint: '#e9eff6',
    floorTint: '#e5cdb0',
    ceilingTint: '#f4f7fb',
    ambientColor: '#dceafa',
    ambientIntensity: 1.55,
    sunColor: '#ffe7cb',
    sunIntensity: 1.85,
    sunPosition: [5.5, 2.3, -0.8],
    fillColor: '#bdd9f7',
    fillIntensity: 0.72,
    lampIntensity: 0.2,
    lampGlowOpacity: 0.14,
    blindStripeOpacity: 0.36,
    blindStripeColor: '#fff1db',
    dustColor: '#fff7e8',
    dustOpacity: 0.48,
    uiGlassBg: 'rgba(250, 252, 255, 0.84)',
    uiInk: '#1b3159',
  },
  afternoon: {
    id: 'afternoon',
    label: '午后暖阳',
    timeRange: '11:30 – 17:59',
    badgeIcon: 'sun',
    wallTint: '#e5dfd8',
    floorTint: '#dfb98c',
    ceilingTint: '#f5efe6',
    ambientColor: '#ebd9c8',
    ambientIntensity: 1.38,
    sunColor: '#ffca7a',
    sunIntensity: 2.35,
    sunPosition: [5.2, 2.9, 0.6],
    fillColor: '#9eb6dc',
    fillIntensity: 0.68,
    lampIntensity: 0.45,
    lampGlowOpacity: 0.32,
    blindStripeOpacity: 0.56,
    blindStripeColor: '#ffd894',
    dustColor: '#ffe2a6',
    dustOpacity: 0.68,
    uiGlassBg: 'rgba(252, 248, 240, 0.86)',
    uiInk: '#1b2f5e',
  },
  night: {
    id: 'night',
    label: '夜晚暖灯',
    timeRange: '18:00 – 05:29',
    badgeIcon: 'moon',
    wallTint: '#6a7aa3',
    floorTint: '#9d826b',
    ceilingTint: '#59678f',
    ambientColor: '#798ebe',
    ambientIntensity: 1.24,
    sunColor: '#8ea8e0',
    sunIntensity: 0.55,
    sunPosition: [5.0, 3.2, -0.4],
    fillColor: '#6276a6',
    fillIntensity: 0.58,
    lampIntensity: 2.85,
    lampGlowOpacity: 0.98,
    blindStripeOpacity: 0.16,
    blindStripeColor: '#a6c0f5',
    dustColor: '#ffd494',
    dustOpacity: 0.48,
    uiGlassBg: 'rgba(246, 242, 234, 0.9)',
    uiInk: '#1b2f5e',
  },
}

export function detectTimePeriod(date = new Date()): TimePeriod {
  const minutes = date.getHours() * 60 + date.getMinutes()
  if (minutes >= 330 && minutes < 690) return 'morning'   // 05:30 - 11:29
  if (minutes >= 690 && minutes < 1080) return 'afternoon' // 11:30 - 17:59
  return 'night'                                           // 18:00 - 05:29
}
