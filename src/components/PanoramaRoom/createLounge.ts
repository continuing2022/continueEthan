import { CircleGeometry, CylinderGeometry, LatheGeometry, PlaneGeometry, TorusGeometry, Vector2, type Object3D } from 'three'
import { rugHeight, tableShift } from './loungeRug'
import { roomModel, type Track } from './roomModel'
import type { RoomFinish } from './roomToon'
import { paintConfetti, textileTexture } from './textilePatterns'

export function createLounge(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number) {
  const { group, mesh, cylinder, box } = roomModel(track, finish)
  const table = group(parent, [-0.36, rugHeight, -2.50 + tableShift], -0.08)
  table.scale.setScalar(0.82)
  table.userData.staticFurniture = true
  table.name = 'lounge-table'
  const walnut = finish('#926143')
  const profile = [[0, 0.337], [0.54, 0.337], [0.57, 0.35], [0.58, 0.379], [0.566, 0.396], [0, 0.396]]
  const slab = mesh(table, track(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 48)),
    finish('#C98F61'), [0, 0, 0])
  slab.scale.z = 0.61
  const grain = track(textileTexture(1024, 512, anisotropy, ctx => {
    ctx.scale(2, 2)
    ctx.fillStyle = '#CA976A'
    ctx.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 82; i++) {
      const y = i * 3.2
      ctx.strokeStyle = i % 3 ? 'rgba(111,63,35,0.12)' : 'rgba(255,236,185,0.34)'
      ctx.lineWidth = 0.5 + i % 4 * 0.23
      ctx.beginPath()
      ctx.moveTo(-5, y)
      ctx.bezierCurveTo(117, y + 9 * Math.sin(i * 0.18), 290, y + 15 * Math.cos(i * 0.12), 520, y)
      ctx.stroke()
    }
    // Print the soft shadows directly onto the veneer in table coordinates.
    ctx.save()
    ctx.translate(256, 128)
    ctx.scale(512 / 1.132, 256 / (1.132 * 0.61))
    ctx.filter = 'blur(10px)'
    ctx.fillStyle = 'rgba(65,29,17,.42)'
    for (const [x, z, r] of [[0.265, 0.024, 0.073], [0.186, 0.205, 0.099]]) {
      ctx.beginPath()
      ctx.arc(x + 0.008, z + 0.012, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.translate(-0.115, 0.033)
    ctx.rotate(0.21)
    ctx.fillRect(-0.222, -0.156, 0.444, 0.312)
    ctx.restore()
  }))
  const veneer = mesh(table, track(new CircleGeometry(0.566, 48)), finish('#FFFFFF', {
    map: grain, emissiveMap: grain, emissive: '#FFE5BD', emissiveIntensity: 0.09,
  }), [0, 0.3962, 0])
  veneer.scale.y = 0.61
  veneer.rotation.x = -Math.PI / 2
  veneer.receiveShadow = true
  veneer.userData.noOutline = true
  const edge = mesh(table, track(new TorusGeometry(0.564, 0.004, 6, 80)), finish('#F4C68F'), [0, 0.396, 0])
  // Match the veneer: positive local Y points toward the sofa on both surfaces.
  edge.rotation.x = -Math.PI / 2
  edge.scale.y = 0.61
  edge.userData.noOutline = true
  // The original oval ran into the cushions. Ease only its rear arc inwards,
  // retaining the table origin, front edge and the grain's world-space alignment.
  for (const part of [slab, veneer, edge]) {
    const { position, uv } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const rear = part === slab ? -position.getZ(i) : position.getY(i)
      if (rear <= 0) continue
      const inset = rear / (1 + 0.63 * (rear / 0.58) ** 2)
      if (part === slab) position.setZ(i, -inset)
      else position.setY(i, inset)
      if (part === veneer) uv.setY(i, 0.5 + inset / 1.132)
    }
    part.geometry.computeVertexNormals()
  }
  const legGeo = track(new LatheGeometry([
    new Vector2(0, 0), new Vector2(0.023, 0), new Vector2(0.028, 0.003), new Vector2(0.03, 0.009),
    new Vector2(0.036, 0.347), new Vector2(0.032, 0.355), new Vector2(0, 0.355),
  ], 24))
  for (const x of [-0.35, 0.35]) for (const z of [-0.16, 0.16]) {
    const leg = mesh(table, legGeo, walnut, [x * 1.13, 0.0045, z < 0 ? -0.105 : z * 1.21])
    leg.rotation.set(z < 0 ? 0.04 : -z * 0.59, 0, x * 0.37)
  }

  const book = group(table, [-0.12, 0.397, 0.025], -0.21)
  book.scale.setScalar(1.12)
  box(book, [0.385, 0.012, 0.267], [0, 0.006, 0], finish('#AC403D'))
  const paper = finish('#F2E2BE')
  for (const side of [-1, 1] as const) {
    const page = group(book, [side * 0.092, 0.023, 0])
    page.rotation.z = side * 0.075
    box(page, [0.184, 0.017, 0.254], [0, 0, 0], paper)
    box(page, [0.184, 0.002, 0.255], [0, 0.002, 0], finish('#D4BB90'), 0.001).userData.noOutline = true
    const print = track(textileTexture(384, 528, anisotropy, ctx => {
      ctx.scale(2, 2)
      ctx.fillStyle = '#FFF6DE'
      ctx.fillRect(0, 0, 192, 264)
      for (let row = 0; row < 2; row++) {
        const y = 12 + row * 125
        ctx.fillStyle = row === 0 ? '#E5C781' : '#B4CFCA'
        ctx.fillRect(10, y, 172, 114)
        ctx.strokeStyle = '#59473C'
        ctx.lineWidth = 3
        ctx.strokeRect(10, y, 172, 114)
        for (let mark = 0; mark < 4; mark++) {
          paintConfetti(ctx, 37 + 38 * mark, y + 43 + (mark % 2) * 31, 23, (side === -1 ? 0 : 1) + mark)
        }
      }
    }))
    const art = mesh(page, track(new PlaneGeometry(0.182, 0.252)),
      finish('#FFFFFF', { map: print }), [0, 0.009, 0])
    art.rotation.x = -Math.PI / 2
  }

  const cup = group(table, [0.265, 0.396, 0.024], 0.12)
  cup.scale.setScalar(1.12)
  const ceramic = finish('#FFF1CE')
  const decal = track(textileTexture(512, 192, anisotropy, ctx => {
    ctx.fillStyle = '#E8BD66'
    ctx.fillRect(0, 0, 512, 192)
    for (let i = 0; i < 7; i++) paintConfetti(ctx, 30 + i * 72, 44 + i % 2 * 85, 23, i)
    ctx.strokeStyle = '#FFFAF0'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(0, 149)
    ctx.lineTo(512, 149)
    ctx.stroke()
  }))
  const mug = mesh(cup, track(new CylinderGeometry(0.063, 0.052, 0.13, 40, 1, true)),
    finish('#FFFFFF', { map: decal }), [0, 0.065, 0])
  mug.rotation.y = Math.PI
  const inside = mesh(cup, track(new LatheGeometry([
    new Vector2(0.062, 0.133), new Vector2(0.057, 0.13), new Vector2(0.054, 0.105),
  ], 40)), ceramic, [0, 0, 0])
  inside.userData.noOutline = true
  cylinder(cup, 0.056, 0.056, 0.003, [0, 0.116, 0], finish('#583223'))
  const rim = mesh(cup, track(new TorusGeometry(0.061, 0.003, 8, 32)), ceramic, [0, 0.133, 0])
  rim.rotation.x = Math.PI / 2
  const handle = mesh(cup, track(new TorusGeometry(0.035, 0.009, 8, 24)), ceramic, [0.063, 0.072, 0])
  handle.scale.y = 1.16

  const glint = mesh(cup, track(new TorusGeometry(0.035, 0.002, 5, 16, 1.65)),
    finish('#FFFBEA', { style: 'flat' }), [0.063, 0.072, 0.008])
  glint.rotation.z = -0.21
  glint.scale.y = 1.16
  glint.userData.noOutline = true

  const plate = group(table, [0.186, 0.397, 0.205])
  cylinder(plate, 0.095, 0.073, 0.014, [0, 0.007, 0], ceramic)
  const biscuit = finish('#DD9755')
  const chocolate = finish('#683F2D')
  for (const side of [-1, 1]) {
    const cookie = group(plate, [side * 0.031, side < 0 ? 0.022 : 0.038, side * 0.013], side)
    cylinder(cookie, 0.043, 0.045, 0.016, [0, 0, 0], biscuit)
    for (const [x, z] of [[-0.018, 0.01], [0.008, -0.022], [0.018, 0.014]]) {
      cylinder(cookie, 0.005, 0.006, 0.003, [x, 0.009, z], chocolate)
    }
  }
}
