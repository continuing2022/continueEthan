import { CircleGeometry, Group, Mesh } from 'three'
import { deckFaceGeometry, deckGeometry } from './kit'
import { lifeTuning } from './params'
import type { LifeContext, LifePart } from './types'

export function createSkateboard(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, mesh, cylinder, rod } = model

  const floorDeckGeo = deckGeometry(track, 0.78, 0.204, 0.013)
  const floorGripGeo = deckFaceGeometry(track, 0.78, 0.204, -0.001, 0.004, true)
  const floorArtGeo = deckFaceGeometry(track, 0.78, 0.204, 0.014, 0.003, false)
  const gripMat = model.finish('#383431')

  // Complete interactive floor skateboard, resting squarely on all four urethane wheels.
  const floor = lifeTuning.skate
  const skate = group(root, floor.position, floor.yaw)
  skate.name = 'life-floor-skate'

  const shadow = new Mesh(
    track(new CircleGeometry(1, 24)),
    model.finish('#544258', { style: 'flat', opacity: 0.21, transparent: true, depthWrite: false }),
  )
  shadow.scale.set(0.148, 0.39, 1)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.002, 0)
  shadow.renderOrder = 1
  skate.add(shadow)

  const wheelR = 0.027
  const axleOffsetZ = 0.054
  const rig = group(skate, [0, wheelR + axleOffsetZ, 0])
  rig.rotation.x = Math.PI / 2

  const floorArtMat = model.finish('#607D67')
  mesh(rig, floorDeckGeo, mats.skateWood, [0, 0, 0])
  mesh(rig, floorGripGeo, gripMat, [0, 0, 0])
  mesh(rig, floorArtGeo, floorArtMat, [0, 0, 0])

  const axles: Group[] = []
  for (const ty of [-0.235, 0.235]) {
    // Riser pad + cast aluminum baseplate + kingpin with orange urethane bushings + T-hanger.
    box(rig, [0.054, 0.072, 0.005], [0, ty, 0.019], mats.rubber, 0.002)
    box(rig, [0.052, 0.068, 0.01], [0, ty, 0.026], mats.hardware, 0.003)
    rod(rig, [0, ty - Math.sign(ty) * 0.012, 0.028], [0, ty, axleOffsetZ], 0.007, mats.rubber)
    const bushing = cylinder(rig, 0.011, 0.012, 0.014, [0, ty - Math.sign(ty) * 0.005, 0.041], mats.brass)
    bushing.rotation.x = Math.PI / 2
    rod(rig, [-0.064, ty, axleOffsetZ], [0.064, ty, axleOffsetZ], 0.011, mats.hardware)
    rod(rig, [0, ty - Math.sign(ty) * 0.022, 0.03], [0, ty, axleOffsetZ], 0.011, mats.hardware)

    const axle = group(rig, [0, ty, axleOffsetZ])
    rod(axle, [-0.098, 0, 0], [0.098, 0, 0], 0.0045, mats.hardware)
    for (const side of [-1, 1]) {
      const wx = side * 0.084
      const wheel = cylinder(axle, wheelR, wheelR, 0.03, [wx, 0, 0], mats.wheel)
      wheel.rotation.z = Math.PI / 2
      const rimCore = cylinder(axle, 0.013, 0.013, 0.031, [wx, 0, 0], mats.brass)
      rimCore.rotation.z = Math.PI / 2
      const nut = cylinder(axle, 0.0055, 0.0055, 0.035, [wx, 0, 0], mats.hardware)
      nut.rotation.z = Math.PI / 2
    }
    axles.push(axle)
  }

  let travel = 0
  let rolling = false
  let dir = 1
  const part: LifePart = { bake: [], noCast: [skate] }
  return {
    part,
    root: skate,
    roll() {
      if (rolling) return false
      if (ctx.reduced) return true
      rolling = true
      dir = 1
      return true
    },
    tick(dt: number) {
      if (!rolling) return false
      const span = floor.duration
      travel += (dir * dt) / span
      if (travel >= 1) {
        travel = 1
        dir = -1
      }
      if (travel <= 0 && dir < 0) {
        travel = 0
        rolling = false
      }
      const eased = travel * travel * (3 - 2 * travel)
      const step = floor.distance * eased
      skate.position.set(
        floor.position[0] + Math.sin(floor.yaw) * step,
        floor.position[1],
        floor.position[2] + Math.cos(floor.yaw) * step,
      )
      const spin = dir * dt * 16
      for (const axle of axles) axle.rotation.x += spin
      return rolling
    },
  }
}
