import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three'
import { roomModel, type Track } from './roomModel'
import { experienceProjection, roomPalette } from './roomPalette'
import { shadowFurniture } from './roomShadows'
import type { RoomFinish } from './roomToon'

export function createExperienceProjector(track: Track, finish: RoomFinish) {
  const { group, box, cylinder } = roomModel(track, finish)
  const root = new Group()
  const projector = group(root, [0, 0.738, 3.18])
  const shell = finish('#E7DDCA')
  const trim = finish(roomPalette.ink)
  const glass = finish('#CBE8FF', { style: 'flat', emissive: '#72ADDD', emissiveIntensity: 0.38 })

  box(projector, [0.56, 0.045, 0.25], [0, 0.027, 0], trim, 0.019)
  box(projector, [0.59, 0.111, 0.28], [0, 0.078, 0], shell, 0.028)
  box(projector, [0.215, 0.01, 0.13], [0, 0.134, -0.027], trim, 0.005)
  const lens = cylinder(projector, 0.047, 0.054, 0.018, [0, 0.142, -0.017], glass)
  box(projector, [0.035, 0.011, 0.008], [0.22, 0.084, -0.141], glass, 0.003)
  for (const x of [-0.23, -0.20, -0.17, -0.14, -0.11]) {
    box(projector, [0.014, 0.032, 0.006], [x, 0.077, -0.141], trim, 0.003)
  }
  shadowFurniture(projector)

  const { center: [x, y, z], width, height, scale } = experienceProjection
  const halfWidth = width * scale / 2
  const halfHeight = height * scale / 2
  const beamGeometry = track(new BufferGeometry())
  beamGeometry.setAttribute('position', new Float32BufferAttribute([
    projector.position.x + lens.position.x, projector.position.y + lens.position.y + 0.01, projector.position.z + lens.position.z,
    x - halfWidth, y - halfHeight, z,
    x + halfWidth, y - halfHeight, z,
    x + halfWidth, y + halfHeight, z,
    x - halfWidth, y + halfHeight, z,
  ], 3))
  beamGeometry.setAttribute('color', new Float32BufferAttribute([
    1, 1, 1, 0.46,
    1, 1, 1, 0.12,
    1, 1, 1, 0.12,
    1, 1, 1, 0.08,
    1, 1, 1, 0.08,
  ], 4))
  beamGeometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1])
  const beamMaterial = track(new MeshBasicMaterial({
    color: '#C9E6FF', vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false,
  }))
  root.add(new Mesh(beamGeometry, beamMaterial))
  return root
}
