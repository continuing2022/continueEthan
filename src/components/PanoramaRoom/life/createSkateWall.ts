import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { createContactShadowTexture } from '../textures'
import { damp, deckFaceGeometry, deckGeometry } from './kit'
import { lifeTuning } from './params'
import { createDeckArtTexture, createGripTexture } from './textures'
import type { LifeContext, LifePart } from './types'

export function createSkateWall(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, mesh, cylinder, rod } = model

  const wallDeckGeo = deckGeometry(track, 0.72, 0.194, 0.012)
  const wallArtGeo = deckFaceGeometry(track, 0.72, 0.194, 0.0129, 0.003, false)
  const floorDeckGeo = deckGeometry(track, 0.78, 0.204, 0.013)
  const floorGripGeo = deckFaceGeometry(track, 0.78, 0.204, -0.001, 0.004, true)
  const floorArtGeo = deckFaceGeometry(track, 0.78, 0.204, 0.014, 0.003, false)
  const gripMat = model.finish('#ffffff', 0.94, 0.02, {
    map: track(createGripTexture(8)),
    side: DoubleSide,
  })

  // West-wall vertical collector display: twin walnut rails + 3 shaped maple decks.
  const mount = group(root, [lifeTuning.skate.mountX, 0, 0])
  mount.name = 'life-skate-wall'
  const zs = lifeTuning.skate.boards.map(board => board.z)
  const zMid = (Math.min(...zs) + Math.max(...zs)) / 2
  const zLen = Math.max(...zs) - Math.min(...zs) + 0.34
  for (const y of [1.82, 2.26]) {
    box(mount, [0.022, 0.036, zLen], [-0.035, y, zMid], mats.walnut, 0.006)
  }

  lifeTuning.skate.boards.forEach((board, index) => {
    const holder = group(mount, [0, board.y, board.z], Math.PI / 2)
    holder.rotation.z = board.tilt
    mesh(holder, wallDeckGeo, mats.oak, [0, 0, 0])
    const deckMat = model.finish('#ffffff', 0.52, 0.03, {
      map: track(createDeckArtTexture(index, 8)),
    })
    const artMesh = mesh(holder, wallArtGeo, deckMat, [0, 0, 0])
    artMesh.userData.noBake = true
    for (const by of [-0.21, 0.21]) {
      const pin = cylinder(holder, 0.007, 0.007, 0.038, [0, by, -0.016], mats.chrome)
      pin.rotation.x = Math.PI / 2
      cylinder(holder, 0.011, 0.011, 0.006, [0, by, 0.016], mats.chrome).rotation.x = Math.PI / 2
    }
  })

  // Complete interactive floor skateboard, resting squarely on all four urethane wheels.
  const floor = lifeTuning.skate.floor
  const skate = group(root, floor.position, floor.yaw)
  skate.name = 'life-floor-skate'

  const shadow = new Mesh(
    track(new PlaneGeometry(0.32, 0.88)),
    track(new MeshBasicMaterial({
      map: track(createContactShadowTexture()),
      color: '#2c2220',
      opacity: 0.38,
      transparent: true,
      depthWrite: false,
    })),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.002, 0)
  shadow.renderOrder = 1
  shadow.userData.noBake = true
  skate.add(shadow)

  const wheelR = 0.027
  const axleOffsetZ = 0.054
  const rig = group(skate, [0, wheelR + axleOffsetZ, 0])
  rig.rotation.x = Math.PI / 2

  const floorArtMat = model.finish('#ffffff', 0.54, 0.03, {
    map: track(createDeckArtTexture(3, 8)),
  })
  mesh(rig, floorDeckGeo, mats.skateWood, [0, 0, 0])
  mesh(rig, floorGripGeo, gripMat, [0, 0, 0])
  mesh(rig, floorArtGeo, floorArtMat, [0, 0, 0])

  const axles: Group[] = []
  for (const ty of [-0.235, 0.235]) {
    // Riser pad + cast aluminum baseplate + kingpin with orange urethane bushings + T-hanger.
    box(rig, [0.054, 0.072, 0.005], [0, ty, 0.019], mats.rubber, 0.002)
    box(rig, [0.052, 0.068, 0.01], [0, ty, 0.026], mats.metal, 0.003)
    rod(rig, [0, ty - Math.sign(ty) * 0.012, 0.028], [0, ty, axleOffsetZ], 0.007, mats.steel)
    const bushing = cylinder(rig, 0.011, 0.012, 0.014, [0, ty - Math.sign(ty) * 0.005, 0.041], mats.rim)
    bushing.rotation.x = Math.PI / 2
    rod(rig, [-0.064, ty, axleOffsetZ], [0.064, ty, axleOffsetZ], 0.011, mats.metal)
    rod(rig, [0, ty - Math.sign(ty) * 0.022, 0.03], [0, ty, axleOffsetZ], 0.011, mats.metal)

    const axle = group(rig, [0, ty, axleOffsetZ])
    rod(axle, [-0.098, 0, 0], [0.098, 0, 0], 0.0045, mats.chrome)
    for (const side of [-1, 1]) {
      const wx = side * 0.084
      const wheel = cylinder(axle, wheelR, wheelR, 0.03, [wx, 0, 0], mats.wheel)
      wheel.rotation.z = Math.PI / 2
      const rimCore = cylinder(axle, 0.013, 0.013, 0.031, [wx, 0, 0], mats.rim)
      rimCore.rotation.z = Math.PI / 2
      const nut = cylinder(axle, 0.0055, 0.0055, 0.035, [wx, 0, 0], mats.chrome)
      nut.rotation.z = Math.PI / 2
    }
    axles.push(axle)
  }

  let travel = 0
  let rolling = false
  let dir = 1
  const part: LifePart = { bake: [mount], noCast: [shadow] }
  return {
    part,
    root: skate,
    setHover(on: boolean) {
      mats.skateWood.emissive.set(on ? '#e7a15a' : '#000000')
      mats.skateWood.emissiveIntensity = on ? 0.32 : 0
    },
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
      if (!rolling) travel = damp(travel, 0, 8, dt)
      return rolling
    },
  }
}
