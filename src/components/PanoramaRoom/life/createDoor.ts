import {
  AdditiveBlending,
  CatmullRomCurve3,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { lifeTuning } from './params'
import { createDoormatTexture, createGapTexture } from './textures'
import type { LifeContext, LifePart } from './types'
import { damp, smoothstep } from './kit'

export function createDoor(ctx: LifeContext) {
  const { track, model, mats, root } = ctx
  const { group, box, cylinder, mesh } = model
  const { position, width, height, openAngleDeg, hookY } = lifeTuning.door
  const openAngle = (openAngleDeg * Math.PI) / 180
  const door = group(root, position)
  door.name = 'life-door'

  const frame = group(door, [0, 0, 0])
  const t = 0.058
  const depth = 0.05
  box(frame, [t, height + t, depth], [-width / 2 - t / 2, (height + t) / 2, 0], mats.walnut, 0.008)
  box(frame, [t, height + t, depth], [width / 2 + t / 2, (height + t) / 2, 0], mats.walnut, 0.008)
  box(frame, [width + t * 2, t, depth], [0, height + t / 2, 0], mats.walnut, 0.008)
  box(frame, [width + t * 2, 0.028, depth + 0.03], [0, 0.014, 0.01], mats.oak, 0.004)

  const hinge = group(door, [-width / 2, 0, 0])
  hinge.name = 'life-door-hinge'
  const panelW = width - 0.036
  const panelH = height - 0.05
  const slab = group(hinge, [width / 2, height / 2, 0.004])
  box(slab, [panelW, panelH, 0.038], [0, 0, 0], mats.slab, 0.01)
  box(slab, [panelW * 0.72, panelH * 0.36, 0.012], [0, panelH * 0.2, 0.02], mats.oak, 0.006)
  box(slab, [panelW * 0.72, panelH * 0.28, 0.012], [0, -panelH * 0.22, 0.02], mats.oak, 0.006)
  for (const y of [0.28, 1.0, 1.7]) {
    cylinder(hinge, 0.014, 0.014, 0.09, [0, y, 0], mats.metal)
  }
  const handle = group(slab, [panelW * 0.36, -0.08, 0.028])
  cylinder(handle, 0.018, 0.018, 0.012, [0, 0, 0], mats.metal).rotation.x = Math.PI / 2
  const lever = cylinder(handle, 0.008, 0.008, 0.11, [0.04, 0, 0.012], mats.metal)
  lever.rotation.z = Math.PI / 2

  // Minimal oak peg rail: vintage cream/terracotta ballcap + canvas tote.
  const hooks = group(door, [-width / 2 - 0.34, hookY, 0.0])
  box(hooks, [0.36, 0.052, 0.02], [0, 0.03, 0.01], mats.oak, 0.007)
  const pegs = [-0.095, 0.095]
  for (const x of pegs) {
    cylinder(hooks, 0.014, 0.014, 0.008, [x, 0.03, 0.022], mats.metal).rotation.x = Math.PI / 2
    const peg = cylinder(hooks, 0.009, 0.011, 0.062, [x, 0.03, 0.052], mats.oak)
    peg.rotation.x = Math.PI / 2
    model.oval(hooks, [0.014, 0.014, 0.01], [x, 0.03, 0.085], mats.oak)
  }

  // Two-tone vintage baseball cap hanging naturally on the left peg, visor pointing down-right.
  const cap = group(hooks, [pegs[0], -0.015, 0.068])
  cap.rotation.set(1.18, 0.18, -0.22)
  const crown = mesh(
    cap,
    track(new SphereGeometry(0.078, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mats.cap,
    [0, 0, 0],
  )
  crown.scale.set(0.96, 0.82, 1.06)
  // Curved terracotta visor arched across the front of the crown.
  const brimGeo = track(model.rounded([0.136, 0.008, 0.092], 0.004).clone())
  const brimPos = brimGeo.getAttribute('position')
  for (let i = 0; i < brimPos.count; i++) {
    const bx = brimPos.getX(i)
    const bz = brimPos.getZ(i)
    const front = (bz + 0.046) / 0.092
    brimPos.setX(i, bx * (1 - 0.22 * front * front))
    brimPos.setY(i, brimPos.getY(i) - 3.2 * bx * bx - 0.012 * front)
  }
  brimGeo.computeVertexNormals()
  mesh(cap, brimGeo, mats.capBrim, [0, 0.003, 0.098])
  model.oval(cap, [0.01, 0.006, 0.01], [0, 0.064, 0], mats.capBrim)
  model.oval(cap, [0.022, 0.014, 0.004], [0, 0.03, 0.072], mats.capBrim).rotation.x = -0.52

  // Tote: tapered canvas body with two loop handles over the right peg.
  const tote = group(hooks, [pegs[1], -0.245, 0.065])
  tote.rotation.z = -0.05
  const bagGeo = track(model.rounded([0.24, 0.27, 0.036], 0.012).clone())
  const bagPos = bagGeo.getAttribute('position')
  for (let i = 0; i < bagPos.count; i++) {
    const y = bagPos.getY(i)
    const t = (0.135 - y) / 0.27
    bagPos.setX(i, bagPos.getX(i) * (0.94 + 0.06 * t))
    bagPos.setZ(i, bagPos.getZ(i) * (0.7 + 0.9 * t))
  }
  bagGeo.computeVertexNormals()
  mesh(tote, bagGeo, mats.canvas, [0, 0, 0])
  box(tote, [0.09, 0.07, 0.004], [0.03, -0.03, 0.024], mats.patch, 0.003)
  for (const side of [-1, 1]) {
    const handle = new CatmullRomCurve3([
      new Vector3(side * 0.07, 0.13, 0.012),
      new Vector3(side * 0.045, 0.2, 0.0),
      new Vector3(side * 0.012, 0.27, -0.012),
      new Vector3(0, 0.282, -0.016),
    ])
    mesh(tote, track(new TubeGeometry(handle, 12, 0.006, 6, false)), mats.canvas, [0, 0, 0])
  }

  const matTex = track(createDoormatTexture(8))
  box(door, [0.58, 0.016, 0.34], [0.02, 0.01, 0.4], mats.oak, 0.004)
  const matFace = mesh(
    door,
    track(new PlaneGeometry(0.54, 0.3)),
    model.finish('#ffffff', 0.94, 0, { map: matTex }),
    [0.02, 0.02, 0.4],
  )
  matFace.rotation.x = -Math.PI / 2
  matFace.userData.noBake = true

  const gapMat = track(new MeshBasicMaterial({
    color: lifeTuning.colors.gap,
    transparent: true,
    opacity: 0.28,
    toneMapped: false,
    depthWrite: false,
  }))
  const strip = new Mesh(track(new PlaneGeometry(width * 0.72, 0.045)), gapMat)
  strip.rotation.x = -Math.PI / 2
  strip.position.set(0, 0.012, 0.05)
  strip.userData.noBake = true
  strip.renderOrder = 3
  door.add(strip)
  const pool = new Mesh(track(new PlaneGeometry(0.72, 0.32)), track(new MeshBasicMaterial({
    map: track(createGapTexture(4)),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  })))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, 0.011, 0.22)
  pool.userData.noBake = true
  pool.renderOrder = 2
  door.add(pool)
  const hall = new Mesh(
    track(new PlaneGeometry(width - 0.04, height - 0.08)),
    track(new MeshBasicMaterial({ color: '#241910' })),
  )
  hall.position.set(0, height / 2, -0.02)
  hall.userData.noBake = true
  door.add(hall)
  const glow = track(new PointLight(lifeTuning.colors.gap, 0.05, 1.7, 2))
  glow.castShadow = false
  glow.position.set(0, 0.08, 0.16)
  door.add(glow)

  let angle = 0
  let target = 0
  let night = 0
  let baseIntensity = 0.05

  const part: LifePart = { bake: [frame, hooks], noCast: [hinge, strip, pool] }
  return {
    part,
    root: door,
    setHover(on: boolean) {
      mats.slab.emissive.set(on ? '#e7a15a' : '#000000')
      mats.slab.emissiveIntensity = on ? 0.34 : 0
    },
    setAmbience(lampGlow: number) {
      night = smoothstep(0.18, 0.92, lampGlow)
      baseIntensity = 0.03 + night * 0.9
      gapMat.opacity = 0.16 + night * 0.78
      pool.material.opacity = 0.05 + night * 0.5
      glow.intensity = baseIntensity
    },
    toggle() {
      const opening = Math.abs(target) < 0.01
      target = opening ? openAngle : 0
      if (ctx.reduced) {
        angle = target
        hinge.rotation.y = angle
      }
      return opening
    },
    tick(dt: number, elapsed: number) {
      const pulse = ctx.reduced ? 1 : 1 + Math.sin(elapsed * 1.35) * 0.04 * night
      glow.intensity = baseIntensity * pulse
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

