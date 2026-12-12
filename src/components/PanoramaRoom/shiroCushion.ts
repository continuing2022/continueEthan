import { BufferGeometry, Float32BufferAttribute, Group, type Object3D } from 'three'
import type { Track } from './roomModel'
import type { bedFabrics } from './bedFabrics'
import profiles from './shiroProfile.json'

// The three closed white regions in the supplied still, levelled by 0.344 rad.
// Radii run clockwise in source pixels, starting at +X. Keep the face UVs in that same frame.
export function shiroCushion(parent: Object3D, track: Track, panel: ReturnType<typeof bedFabrics>) {
  const cushion = new Group()
  cushion.position.set(0.27, 0.572, -0.485)
  cushion.rotation.set(-0.42, 0, -0.08)
  parent.add(cushion)
  const scale = 0.63 / 1452
  profiles.forEach(({ cx, cy, radii }, part) => {
    const ear = part !== 0
    const n = radii.length
    const rings = ear ? 12 : 22
    // Attenuate small contour ripples toward the crown, preserving the sampled seam.
    const smooth = radii.map((_, i) => {
      let sum = 0
      for (let k = -9; k <= 9; k++) sum += radii[(i + k + n) % n]
      return sum / 19
    })
    const vertices: number[] = []
    const uv: number[] = []
    const indices: number[] = []
    for (let j = 0; j <= rings; j++) {
      const angle = Math.PI * j / rings
      const radial = Math.sin(angle)
      const depth = Math.cos(angle)
      for (let i = 0; i < n; i++) {
        const theta = i * Math.PI * 2 / n
        const r = (smooth[i] + (radii[i] - smooth[i]) * radial ** 9) * radial
        const x = cx + r * Math.cos(theta)
        const y = cy + r * Math.sin(theta)
        // Round the filling into the seam, keeping the two floppy ears behind the cheeks.
        const z = Math.sign(depth) * Math.abs(depth) ** 0.78 * (ear ? 0.035 : 0.101)
        vertices.push((x + 43) * scale, -(y + 11) * scale, z - (ear ? 0.018 : 0))
        if (ear) uv.push(0.5 + (x - cx) / 400, 0.5 - (y - cy) / 184)
        else if (j > rings / 2) uv.push(0.5 + x / 3000, 0.55 - y / 3000)
        else uv.push((x + 600) / 1200, 1 - (y + 384) / 768)
        if (j === rings) continue
        const a = j * n + i
        const b = j * n + (i + 1) % n
        if (j > 0) indices.push(a, b, a + n)
        if (j < rings - 1) indices.push(b, b + n, a + n)
      }
    }
    const geometry = track(new BufferGeometry())
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const normals = geometry.getAttribute('normal')
    for (let i = 0; i < n; i++) {
      normals.setXYZ(i, 0, 0, 1)
      normals.setXYZ(rings * n + i, 0, 0, -1)
    }
    panel((['shiro', 'earL', 'earR'] as const)[part], geometry, null, 'minky',
      ear ? 0.17 : 0.52, ear ? 0.08 : 0.33, [0, 0, 0], cushion)
  })
}
