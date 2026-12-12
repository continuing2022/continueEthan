export type LifePropId = 'door' | 'skate'

export const lifeKeys = [
  { id: 'door', key: 'd', label: '开门联系', hint: '推开门，查看简历与联系方式' },
  { id: 'skate', key: 'k', label: '滑一下', hint: '把地上的滑板蹬出去' },
] as const satisfies ReadonlyArray<{ id: LifePropId; key: string; label: string; hint: string }>

export const lifeTuning = {
  views: {
    door: { yaw: 38, pitch: -1 },
    skate: { yaw: -179, pitch: -24 },
  },
  door: {
    position: [3.08, 0, -3.762] as [number, number, number],
    width: 0.8,
    height: 2.02,
    openAngleDeg: -70,
    actionDelayMs: 860,
  },
  skate: {
    position: [-0.27, 0, 3.01] as [number, number, number],
    yaw: Math.PI / 2,
    distance: 0.45,
    duration: 0.82,
  },
}
