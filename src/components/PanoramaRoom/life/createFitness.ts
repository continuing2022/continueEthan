import {
  CatmullRomCurve3,
  CylinderGeometry,
  InstancedMesh,
  PlaneGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { commitInstances, setInstance } from './kit'
import { lifeTuning } from './params'
import { createCalendarTexture, createYogaTexture } from './textures'
import type { LifeContext, LifePart } from './types'

export function createFitness(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, mesh, cylinder, rod, oval } = model
  const cfg = lifeTuning.fitness

  // Low-profile 2-tier slanted matte-steel & walnut rack facing into the room (-Z).
  const rack = group(root, cfg.rack, Math.PI)
  rack.name = 'life-dumbbell-rack'
  ctx.place(rack, 0.72, 0.36)

  const sideX = 0.285
  for (const side of [-1, 1]) {
    const x = side * sideX
    box(rack, [0.034, 0.022, 0.29], [x, 0.015, 0], mats.walnut, 0.006)
    for (const z of [-0.11, 0.11]) {
      cylinder(rack, 0.018, 0.018, 0.008, [x, 0.004, z], mats.rubber)
    }
    rod(rack, [x, 0.02, 0.115], [x, 0.405, 0.02], 0.016, mats.walnut)
    rod(rack, [x, 0.02, -0.115], [x, 0.405, -0.055], 0.016, mats.walnut)
    box(rack, [0.04, 0.024, 0.115], [x, 0.414, -0.018], mats.oak, 0.006)
  }
  // Warm oak lower stretcher tying into the neighbouring mid-century credenza.
  box(rack, [sideX * 2 - 0.02, 0.028, 0.048], [0, 0.08, -0.01], mats.oak, 0.006)

  const tiers = [
    { y: 0.185, z: 0.026, scales: [1.06, 1.14] as const },
    { y: 0.355, z: -0.016, scales: [0.84, 0.94] as const },
  ]
  for (const tier of tiers) {
    const tray = group(rack, [0, tier.y, tier.z])
    tray.rotation.x = 0.14
    box(tray, [sideX * 2 - 0.016, 0.012, 0.13], [0, -0.038, 0], mats.steel, 0.003)
    box(tray, [sideX * 2 - 0.016, 0.02, 0.01], [0, -0.028, 0.062], mats.steel, 0.003)
    box(tray, [sideX * 2 - 0.016, 0.02, 0.01], [0, -0.028, -0.062], mats.steel, 0.003)
  }

  // Ergonomic brushed-chrome handles + 6-sided rubber-coated hex heads.
  const gripGeo = track(new CylinderGeometry(0.0135, 0.0135, 0.118, 14))
  const swellGeo = track(new CylinderGeometry(0.0155, 0.0155, 0.056, 14))
  const hexGeo = track(new CylinderGeometry(0.052, 0.052, 0.038, 6))
  const collarGeo = track(new CylinderGeometry(0.043, 0.043, 0.044, 6))

  const pairCount = 4
  const grips = track(new InstancedMesh(gripGeo, mats.chrome, pairCount))
  const swells = track(new InstancedMesh(swellGeo, mats.chrome, pairCount))
  const hexes = track(new InstancedMesh(hexGeo, mats.hex, pairCount * 2))
  const collars = track(new InstancedMesh(collarGeo, mats.steel, pairCount * 2))

  let dIdx = 0
  let hIdx = 0
  for (const tier of tiers) {
    for (const [slot, x] of ([-0.142, 0.142] as const).entries()) {
      const s = tier.scales[slot]
      const y = tier.y + 0.012 * s
      const z = tier.z
      const rot: readonly [number, number, number] = [0.22, 0, Math.PI / 2]
      setInstance(grips, dIdx, [x, y, z], rot, [1, 1, 1])
      setInstance(swells, dIdx, [x, y, z], rot, [1, 1, 1])
      for (const side of [-1, 1]) {
        const hx = x + side * (0.058 + 0.018 * s)
        setInstance(hexes, hIdx, [hx, y, z], rot, [s, s * 0.95, s])
        setInstance(collars, hIdx, [hx, y, z], rot, [s, s * 0.95, s])
        hIdx += 1
      }
      dIdx += 1
    }
  }
  commitInstances(grips)
  commitInstances(swells)
  commitInstances(hexes)
  commitInstances(collars)
  rack.add(grips, swells, hexes, collars)

  // Sculpted matte-sage competition kettlebell on a rubber floor disc beside the rack.
  const bell = group(root, cfg.kettlebell, -0.35)
  ctx.place(bell, 0.26, 0.26)
  cylinder(bell, 0.105, 0.108, 0.01, [0, 0.005, 0], mats.rubber)
  cylinder(bell, 0.072, 0.058, 0.036, [0, 0.028, 0], mats.kettle)
  oval(bell, [0.082, 0.076, 0.082], [0, 0.086, 0], mats.kettle)
  const handleCurve = new CatmullRomCurve3([
    new Vector3(-0.052, 0.132, 0),
    new Vector3(-0.064, 0.192, 0),
    new Vector3(0, 0.212, 0),
    new Vector3(0.064, 0.192, 0),
    new Vector3(0.052, 0.132, 0),
  ])
  mesh(bell, track(new TubeGeometry(handleCurve, 20, 0.0125, 10, false)), mats.steel, [0, 0, 0])

  // Rolled yoga mat with twin leather carry straps resting horizontally below the check-in board.
  const mat = group(root, cfg.mat.position, 0.06)
  mat.name = 'life-yoga-mat'
  ctx.place(mat, 0.64, 0.2)
  const roll = group(mat, [0, 0.058, 0])
  roll.rotation.z = Math.PI / 2
  const yogaTex = track(createYogaTexture(4))
  yogaTex.repeat.set(2, 8)
  const yogaMat = model.finish('#ffffff', 0.88, 0.01, { map: yogaTex })
  cylinder(roll, 0.056, 0.056, 0.58, [0, 0, 0], yogaMat)
  cylinder(roll, 0.023, 0.023, 0.584, [0, 0, 0], mats.rubber)
  for (const sy of [-0.16, 0.16]) {
    const strap = mesh(roll, track(new TorusGeometry(0.059, 0.005, 8, 20)), mats.walnut, [0, sy, 0])
    strap.rotation.x = Math.PI / 2
  }
  rod(roll, [0.06, -0.16, 0], [0.06, 0.16, 0], 0.0045, mats.walnut)

  // Walnut-framed training check-in board on the south wall, aligned level with the gallery.
  const boardCfg = cfg.board
  const board = group(root, boardCfg.position, Math.PI)
  board.rotation.z = boardCfg.tilt
  const [bw, bh] = boardCfg.size
  box(board, [bw + 0.036, bh + 0.036, 0.022], [0, 0, -0.004], mats.walnut, 0.006)
  box(board, [bw, bh, 0.01], [0, 0, 0.004], mats.paper, 0.003)
  const page = mesh(
    board,
    track(new PlaneGeometry(bw - 0.024, bh - 0.024)),
    model.finish('#ffffff', 0.92, 0, { map: track(createCalendarTexture(8)) }),
    [0, 0, 0.011],
  )
  page.userData.noBake = true

  const part: LifePart = { bake: [rack, bell, mat, board], noCast: [page] }
  return { part }
}
