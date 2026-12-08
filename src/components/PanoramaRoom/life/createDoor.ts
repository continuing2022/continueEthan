import { PlaneGeometry } from 'three'
import { lifeTuning } from './params'
import type { LifeContext, LifePart } from './types'
import { damp } from './kit'

export function createDoor(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, cylinder, mesh } = model
  const { position, width, height, openAngleDeg } = lifeTuning.door
  const openAngle = (openAngleDeg * Math.PI) / 180
  const door = group(root, position)
  door.name = 'life-door'

  const frame = group(door, [0, 0, 0])
  const t = 0.058
  const depth = 0.05
  box(frame, [t, height + t, depth], [-width / 2 - t / 2, (height + t) / 2, 0], mats.wood, 0.008)
  box(frame, [t, height + t, depth], [width / 2 + t / 2, (height + t) / 2, 0], mats.wood, 0.008)
  box(frame, [width + t * 2, t, depth], [0, height + t / 2, 0], mats.wood, 0.008)
  box(frame, [width + t * 2, 0.028, depth + 0.03], [0, 0.014, 0.01], mats.wood, 0.004)

  const hinge = group(door, [-width / 2, 0, 0])
  hinge.name = 'life-door-hinge'
  const panelW = width - 0.036
  const panelH = height - 0.05
  const slab = group(hinge, [width / 2, height / 2, 0.004])
  box(slab, [panelW, panelH, 0.038], [0, 0, 0], mats.wood, 0.01)
  box(slab, [panelW * 0.72, panelH * 0.36, 0.012], [0, panelH * 0.2, 0.02], mats.wood, 0.006)
  box(slab, [panelW * 0.72, panelH * 0.28, 0.012], [0, -panelH * 0.22, 0.02], mats.wood, 0.006)
  for (const y of [0.28, 1.0, 1.7]) {
    cylinder(hinge, 0.014, 0.014, 0.09, [0, y, 0], mats.brass)
  }
  const handle = group(slab, [panelW * 0.36, -0.08, 0.028])
  cylinder(handle, 0.018, 0.018, 0.012, [0, 0, 0], mats.brass).rotation.x = Math.PI / 2
  const lever = cylinder(handle, 0.008, 0.008, 0.11, [0.04, 0, 0.012], mats.brass)
  lever.rotation.z = Math.PI / 2


  mesh(door, track(new PlaneGeometry(width, height)),
    model.finish('#563A30'), [0, height / 2, -0.019])

  let angle = 0
  let target = 0
  const part: LifePart = { bake: [frame], noCast: [hinge] }
  return {
    part,
    root: door,
    toggle() {
      const opening = target === 0
      target = opening ? openAngle : 0
      if (ctx.reduced) {
        angle = target
        hinge.rotation.y = angle
      }
      return opening
    },
    tick(dt: number) {
      if (Math.abs(target - angle) < 0.004) {
        angle = target
        hinge.rotation.y = angle
        return false
      }
      angle = damp(angle, target, 6.5, dt)
      hinge.rotation.y = angle
      return true
    },
  }
}
