import {
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { commitInstances, damp, setInstance, strandGeometry } from './kit'
import { lifeTuning } from './params'
import { createBackboardTexture } from './textures'
import type { LifeContext, LifePart } from './types'

const homes: Array<readonly [number, number, number]> = [
  [0, 0.304, 0],
  [0, 0.112, 0],
]
const rots: Array<readonly [number, number, number]> = [
  [0.35, 0.65, 0.22],
  [1.05, 1.85, -0.4],
]

export function createBasketball(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, mesh, cylinder, rod } = model
  const cfg = lifeTuning.basketball
  const doorCfg = lifeTuning.door
  const [dx, , dz] = doorCfg.position

  const hoop = group(root, [dx, 0, dz])
  hoop.name = 'life-hoop'

  // Over-door steel mounting straps hooking onto the top of the door header.
  const headerTop = doorCfg.height + 0.058
  const board = group(hoop, [0, cfg.backboardY, 0.028])
  const strapDrop = cfg.backboardY - headerTop
  for (const x of [-0.17, 0.17]) {
    box(board, [0.026, strapDrop + 0.14, 0.008], [x, -strapDrop / 2 + 0.04, -0.014], mats.steel, 0.002)
    box(board, [0.026, 0.008, 0.042], [x, -strapDrop, -0.032], mats.steel, 0.002)
    box(board, [0.026, 0.032, 0.008], [x, -strapDrop - 0.014, -0.05], mats.steel, 0.002)
  }

  // Slim dark-steel perimeter frame + glossy acrylic backboard with shooter's square.
  const bw = 0.56
  const bh = 0.37
  box(board, [bw + 0.018, bh + 0.018, 0.014], [0, 0, -0.004], mats.steel, 0.006)
  box(board, [bw, bh, 0.012], [0, 0, 0.003], model.finish('#f7f9fb', 0.22, 0.04), 0.005)
  const face = mesh(
    board,
    track(new PlaneGeometry(bw - 0.012, bh - 0.012)),
    model.finish('#ffffff', 0.24, 0.03, { map: track(createBackboardTexture(8)) }),
    [0, 0, 0.01],
  )
  face.userData.noBake = true

  // Breakaway spring bracket + orange powder-coated steel rim.
  const rimYRel = cfg.rimY - cfg.backboardY
  box(board, [0.086, 0.068, 0.012], [0, rimYRel - 0.006, 0.015], mats.rim, 0.003)
  box(board, [0.072, 0.014, 0.044], [0, rimYRel + 0.004, 0.036], mats.rim, 0.003)
  for (const x of [-0.018, 0.018]) {
    const spring = cylinder(board, 0.0075, 0.0075, 0.028, [x, rimYRel - 0.016, 0.028], mats.chrome)
    spring.rotation.x = Math.PI / 2
  }
  const rimR = 0.114
  const rimZ = cfg.rimDepth
  for (const side of [-1, 1]) {
    rod(board, [side * 0.032, rimYRel - 0.022, 0.02], [side * 0.068, rimYRel - 0.004, rimZ - 0.028 - rimR * 0.72], 0.0045, mats.rim)
  }

  const rimAnchor = group(hoop, [0, cfg.rimY, rimZ])
  const rim = mesh(rimAnchor, track(new TorusGeometry(rimR, 0.0082, 10, 32)), mats.rim, [0, 0, 0])
  rim.rotation.x = Math.PI / 2

  const mouth = new Object3D()
  rimAnchor.add(mouth)

  // Real 3D woven diamond cord net (12 loops x 4 tiers merged into a single mesh).
  const netPivot = group(rimAnchor, [0, -0.006, 0])
  const loops = 12
  const tiers = [
    { y: 0, r: rimR - 0.004 },
    { y: -0.042, r: 0.091 },
    { y: -0.086, r: 0.074 },
    { y: -0.13, r: 0.068 },
    { y: -0.172, r: 0.072 },
  ]
  type P3 = readonly [number, number, number]
  const node = (tier: number, i: number): P3 => {
    const { y, r } = tiers[tier]
    const a = ((i + (tier % 2) * 0.5) / loops) * Math.PI * 2
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  const cords: Array<readonly [P3, P3]> = []
  for (let t = 0; t < tiers.length - 1; t++) {
    for (let i = 0; i < loops; i++) {
      const top = node(t, i)
      const left = node(t + 1, (i - (t % 2 === 0 ? 1 : 0) + loops) % loops)
      const right = node(t + 1, (i + (t % 2 === 0 ? 0 : 1)) % loops)
      cords.push([top, left], [top, right])
    }
  }
  const net = mesh(netPivot, strandGeometry(track, cords, 0.0021, 5), mats.net, [0, 0, 0])
  net.userData.noBake = true

  // Sleek cylindrical walnut & matte-steel 2-ball vertical caddy.
  const rack = group(root, cfg.rack)
  rack.name = 'life-ball-rack'
  ctx.place(rack, 0.34, 0.34)
  cylinder(rack, 0.132, 0.138, 0.022, [0, 0.015, 0], mats.walnut)
  const cageR = 0.112
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4
    const x = Math.cos(a) * cageR
    const z = Math.sin(a) * cageR
    cylinder(rack, 0.01, 0.01, 0.008, [x * 0.96, 0.004, z * 0.96], mats.rubber)
    cylinder(rack, 0.0055, 0.0055, 0.355, [x, 0.198, z], mats.steel)
  }
  for (const y of [0.155, 0.368]) {
    const hoopRing = mesh(rack, track(new TorusGeometry(cageR, 0.0055, 8, 28)), mats.steel, [0, y, 0])
    hoopRing.rotation.x = Math.PI / 2
  }

  const ballGeo = track(new SphereGeometry(0.096, 24, 18))
  const balls = track(new InstancedMesh(ballGeo, mats.ball, homes.length))
  homes.forEach((pos, index) => setInstance(balls, index, pos, rots[index]))
  commitInstances(balls)
  rack.add(balls)

  const ballHome = new Object3D()
  ballHome.position.set(...homes[0])
  rack.add(ballHome)

  const shotBall = new Mesh(ballGeo, mats.ball)
  shotBall.visible = false
  shotBall.userData.noBake = true
  shotBall.userData.noCast = true
  root.add(shotBall)

  const start = new Vector3()
  const end = new Vector3()
  const control = new Vector3()
  const point = new Vector3()
  let phase: 'idle' | 'arc' | 'drop' = 'idle'
  let phaseT = 0
  let wobble = 0

  function restore() {
    setInstance(balls, 0, homes[0], rots[0])
    shotBall.visible = false
    phase = 'idle'
  }

  const part: LifePart = { bake: [board, rack], noCast: [net, shotBall] }
  return {
    part,
    click: [hoop, rack, shotBall],
    setHover(on: boolean) {
      mats.ball.emissive.set(on ? '#ffd0aa' : '#000000')
      mats.ball.emissiveIntensity = on ? 0.28 : 0
    },
    shoot() {
      if (phase !== 'idle') return false
      ballHome.getWorldPosition(start)
      mouth.getWorldPosition(end)
      control.copy(start).lerp(end, 0.42)
      control.y = Math.max(start.y, end.y) + cfg.arcHeight
      setInstance(balls, 0, homes[0], rots[0], [0.001, 0.001, 0.001])
      shotBall.visible = true
      shotBall.position.copy(start)
      phase = 'arc'
      phaseT = 0
      if (ctx.reduced) {
        wobble = 1
        restore()
      }
      return true
    },
    tick(dt: number) {
      let busy = false
      if (phase === 'arc' || phase === 'drop') {
        busy = true
        phaseT += dt / (phase === 'arc' ? cfg.duration : 0.28)
        const t = Math.min(1, phaseT)
        if (phase === 'arc') {
          const u = 1 - t
          point.set(0, 0, 0)
            .addScaledVector(start, u * u)
            .addScaledVector(control, 2 * u * t)
            .addScaledVector(end, t * t)
          shotBall.position.copy(point)
          shotBall.rotation.x += dt * 7
          shotBall.rotation.z += dt * 3
          if (t >= 1) {
            phase = 'drop'
            phaseT = 0
            wobble = 1
          }
        } else {
          shotBall.position.copy(end)
          shotBall.position.y -= t * 0.16
          if (t >= 1) restore()
        }
      }
      if (wobble > 0.02) {
        busy = true
        netPivot.rotation.z = Math.sin(wobble * 18) * 0.11 * wobble
        netPivot.rotation.x = Math.sin(wobble * 23) * 0.07 * wobble
        wobble = damp(wobble, 0, 3.2, dt)
      } else if (netPivot.rotation.z !== 0 || netPivot.rotation.x !== 0) {
        netPivot.rotation.set(0, 0, 0)
      }
      return busy
    },
  }
}
