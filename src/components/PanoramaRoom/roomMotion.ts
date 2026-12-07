import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Line, LineBasicMaterial, Vector3, type Object3D } from 'three'
import type { Track } from './roomModel'

/** Three fine wisps, sharing one gently curling centreline. */
export function createCupSteam(cup: Object3D, track: Track) {
  const path = new CatmullRomCurve3([
    new Vector3(0, 0, 0), new Vector3(-0.008, 0.025, 0.003),
    new Vector3(0.006, 0.049, -0.003), new Vector3(0.013, 0.072, 0.004),
  ])
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(path.getPoints(18).flatMap(p => p.toArray()), 3))
  const wisps = [-0.013, 0.012, 0.001].map((x, i) => {
    const material = track(new LineBasicMaterial({ color: '#f2e7da', transparent: true, depthWrite: false }))
    const wisp = new Line(geometry, material)
    wisp.position.set(x, 0.112, 0.006 * i - 0.006)
    cup.add(wisp)
    return wisp
  })
  return (elapsed: number) => {
    wisps.forEach((wisp, i) => {
      const phase = (elapsed * 0.33 + i / wisps.length) % 1
      wisp.position.y = 0.112 + phase * 0.08
      wisp.scale.y = 0.48 + phase * 0.7
      wisp.rotation.y = elapsed * 0.42 + i * 2
      wisp.rotation.z = 0.14 * Math.sin(elapsed + i)
      wisp.material.opacity = Math.sin(phase * Math.PI) * 0.37
    })
  }
}
