/**
 * Tunable life-prop layout.
 * Origin is the floor center. +Y is up. North wall is z=-3.8 (yaw 0, 项目画廊),
 * east wall x=3.8 (yaw 90, 窗和书桌), south wall z=3.8 (yaw 180, 经历墙),
 * west wall x=-3.8 (yaw -90, 笔记角). Camera sits at (0, 1.5, 0).
 * The door occupies the empty north-wall span to the right of the gallery frames.
 */
export type LifePropId = 'door' | 'basketball' | 'skate'
export type DoorAction = 'contact' | 'home'

export const lifeKeys = [
  { id: 'door', key: 'd', label: '出门逛逛', hint: '开门，并打开联系方式' },
  { id: 'basketball', key: 'b', label: '投个篮', hint: '让篮球走一条弧线' },
  { id: 'skate', key: 'k', label: '滑一下', hint: '把地上的滑板蹬出去' },
] as const satisfies ReadonlyArray<{ id: LifePropId; key: string; label: string; hint: string }>

export const lifeTuning = {
  /** contact opens the resume / contact card. home navigates to `/`. */
  doorAction: 'contact' as DoorAction,
  views: {
    door: { yaw: 34, pitch: -1 },
    basketball: { yaw: 37, pitch: 5 },
    skate: { yaw: -135, pitch: -8 },
  },
  colors: {
    doorSlab: '#c49262',
    doorFrame: '#8d5c3c',
    metal: '#c5ccd1',
    iron: '#3e444c',
    ball: '#e4682a',
    hoodie: '#6a7c90',
    cap: '#2f4a6b',
    lanyard: '#c2ae8c',
    shoe: '#f4f0e8',
    shoeSole: '#2c3036',
    shoeTab: '#8d5d4c',
    mat: '#8a7260',
    paper: '#f3eee4',
    tape: '#e4d3a4',
    jerseyNumber: '#d2652c',
    yoga: '#6d7e8c',
    towel: '#e4d0b2',
    cup: '#efe4d2',
    rugA: '#cbb89f',
    rugB: '#8f9aa3',
    gap: '#ffb15e',
  },
  door: {
    /** Threshold center, just inside the north wall. */
    position: [3.08, 0, -3.762] as [number, number, number],
    width: 0.8,
    height: 2.02,
    /** Negative swings the latch edge into the room. */
    openAngleDeg: -70,
    actionDelayMs: 860,
    hookY: 1.54,
  },
  basketball: {
    rack: [3.52, 0, -3.28] as [number, number, number],
    /** Over-door acrylic backboard center height. */
    backboardY: 2.42,
    rimY: 2.27,
    /** How far the rim center sits out from the door wall. */
    rimDepth: 0.19,
    arcHeight: 0.72,
    duration: 0.9,
  },
  skate: {
    /** West wall display rack, south of the notes board. */
    mountX: -3.74,
    boards: [
      { z: 2.46, y: 2.02, tilt: 0.025 },
      { z: 2.82, y: 2.09, tilt: -0.02 },
      { z: 3.18, y: 2.02, tilt: 0.02 },
    ],
    floor: {
      position: [-1.62, 0, 2.44] as [number, number, number],
      yaw: 1.92,
      distance: 0.52,
      duration: 0.82,
    },
  },
  fitness: {
    rack: [2.04, 0, 3.34] as [number, number, number],
    kettlebell: [2.52, 0, 3.36] as [number, number, number],
    mat: {
      position: [-2.92, 0, 3.56] as [number, number, number],
      lean: 0,
    },
    /** South wall training calendar, west of the corkboard. */
    board: {
      position: [-2.92, 1.68, 3.755] as [number, number, number],
      tilt: 0,
      size: [0.56, 0.74] as [number, number],
    },
  },
}
