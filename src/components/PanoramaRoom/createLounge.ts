import { CircleGeometry, LatheGeometry, PlaneGeometry, SpotLight, TorusGeometry, Vector2, type Object3D } from 'three'
import { paintCharacterFace } from './createBedding'
import { roomModel, type Track } from './roomModel'
import type { RoomFinish } from './roomToon'
import { paintConfetti, textileTexture } from './textilePatterns'

export function createLounge(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  const { group, mesh, cylinder, rod, box } = roomModel(track, finish)
  const rugImage = new Image()
  rugImage.decoding = 'async'
  track({ dispose: () => { rugImage.onload = null } })
  const rugMap = track(textileTexture(864, 608, anisotropy, ctx => {
    const { width, height } = ctx.canvas
    ctx.beginPath()
    ctx.roundRect(0, 0, width, height, 27)
    ctx.clip()
    ctx.fillStyle = '#93B9DF'
    ctx.fillRect(0, 0, width, height)
    rugImage.onload = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(rugImage, 0, 0, width, height)
      rugMap.needsUpdate = true
      wake()
    }
  }))
  rugImage.src = `${import.meta.env.BASE_URL}scene/lounge-rug.jpg`
  const rug = mesh(parent, track(new PlaneGeometry(2.92, 1.88)), finish('#FFFFFF', {
    map: rugMap, alphaTest: 0.4, emissiveMap: rugMap, emissive: '#FFFFFF', emissiveIntensity: 0.26,
  }), [-0.02, 0.012, -2.64])
  rug.rotation.x = -Math.PI / 2
  rug.receiveShadow = true
  rug.userData.noOutline = true

  const table = group(parent, [-0.36, 0.012, -2.50], -0.08)
  table.scale.setScalar(0.82)
  const walnut = finish('#926143')
  const profile = [[0, 0.337], [0.54, 0.337], [0.57, 0.35], [0.58, 0.379], [0.566, 0.396], [0, 0.396]]
  const slab = mesh(table, track(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 48)),
    finish('#C98F61'), [0, 0, 0])
  slab.scale.z = 0.61
  const grain = track(textileTexture(512, 256, anisotropy, ctx => {
    ctx.fillStyle = '#CA976A'
    ctx.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 29; i++) {
      const y = i * 9
      ctx.strokeStyle = i % 3 ? 'rgba(117,69,40,0.16)' : 'rgba(255,225,173,0.25)'
      ctx.lineWidth = i % 3 + 1
      ctx.beginPath()
      ctx.moveTo(-5, y)
      ctx.bezierCurveTo(150, y + 17 * Math.sin(i * 0.3), 283, y - 12, 517, y + 2)
      ctx.stroke()
    }
  }))
  const veneer = mesh(table, track(new CircleGeometry(0.566, 48)), finish('#FFFFFF', {
    map: grain, emissiveMap: grain, emissive: '#FFE5BD', emissiveIntensity: 0.09,
  }), [0, 0.3962, 0])
  veneer.scale.y = 0.61
  veneer.rotation.x = -Math.PI / 2
  veneer.receiveShadow = true
  veneer.userData.noOutline = true
  for (const x of [-0.35, 0.35]) {
    for (const z of [-0.16, 0.16]) rod(table, [x * 1.13, 0.012, z * 1.21], [x, 0.35, z], 0.031, walnut)
  }

  const book = group(table, [-0.12, 0.397, 0.025], -0.21)
  box(book, [0.385, 0.012, 0.267], [0, 0.006, 0], finish('#AC403D'))
  const paper = finish('#F2E2BE')
  for (const side of [-1, 1] as const) {
    const page = group(book, [side * 0.092, 0.023, 0])
    page.rotation.z = side * 0.075
    box(page, [0.184, 0.01, 0.254], [0, 0, 0], paper)
    const print = track(textileTexture(192, 264, anisotropy, ctx => {
      ctx.fillStyle = '#FFF6DE'
      ctx.fillRect(0, 0, 192, 264)
      for (let row = 0; row < 2; row++) {
        const y = 12 + row * 125
        ctx.fillStyle = row === 0 ? '#E5C781' : '#B4CFCA'
        ctx.fillRect(10, y, 172, 114)
        ctx.strokeStyle = '#59473C'
        ctx.lineWidth = 3
        ctx.strokeRect(10, y, 172, 114)
        ctx.save()
        ctx.translate(row === 0 ? 17 : 62, y + 10)
        ctx.scale(0.48, 0.49)
        paintCharacterFace(ctx, (side === -1) === (row === 0) ? 'shin-chan' : 'shiro')
        ctx.restore()
        paintConfetti(ctx, row === 0 ? 151 : 38, y + 31, 23, 3)
      }
    }))
    const art = mesh(page, track(new PlaneGeometry(0.182, 0.252)),
      finish('#FFFFFF', { map: print }), [0, 0.0055, 0])
    art.rotation.x = -Math.PI / 2
  }

  const cup = group(table, [0.265, 0.396, 0.024], 0.12)
  const ceramic = finish('#FFF1CE')
  const decal = track(textileTexture(512, 192, anisotropy, ctx => {
    ctx.fillStyle = '#E8BD66'
    ctx.fillRect(0, 0, 512, 192)
    for (let i = 0; i < 7; i++) paintConfetti(ctx, 30 + i * 72, 44 + i % 2 * 85, 23, i)
    ctx.translate(191, 28)
    ctx.scale(0.54, 0.65)
    paintCharacterFace(ctx, 'shiro')
  }))
  const mug = cylinder(cup, 0.063, 0.052, 0.13, [0, 0.065, 0], finish('#FFFFFF', { map: decal }))
  mug.rotation.y = Math.PI
  cylinder(cup, 0.058, 0.058, 0.002, [0, 0.131, 0], finish('#735039'))
  const rim = mesh(cup, track(new TorusGeometry(0.061, 0.003, 8, 32)), ceramic, [0, 0.133, 0])
  rim.rotation.x = Math.PI / 2
  const handle = mesh(cup, track(new TorusGeometry(0.035, 0.009, 8, 24)), ceramic, [0.063, 0.072, 0])
  handle.scale.y = 1.16

  // A shaded wall lamp lights the left arm of the sofa after sunset.
  const lamp = group(parent, [-1.82, 1.72, -3.76])
  const brass = finish('#AE8056')
  box(lamp, [0.13, 0.19, 0.034], [0, 0, 0], brass, 0.018)
  rod(lamp, [0, 0, 0], [0, 0.11, 0.23], 0.018, brass)
  const shade = finish('#CA8559', { emissive: '#FFB063', emissiveIntensity: 0 })
  cylinder(lamp, 0.064, 0.145, 0.14, [0, 0.048, 0.23], shade)
  cylinder(lamp, 0.13, 0.13, 0.012, [0, -0.025, 0.23], ceramic)
  const light = track(new SpotLight('#FFD3A0', 0, 3.8, 0.84, 0.8, 1.6))
  light.position.set(0, -0.037, 0.23)
  light.target.position.set(0.47, -1.35, 0.86)
  lamp.add(light, light.target)
  return { light, shade }
}
