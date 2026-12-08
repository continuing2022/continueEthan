import { PlaneGeometry, SphereGeometry, type Object3D } from 'three'
import { roomModel, type Track } from './roomModel'
import type { RoomFinish } from './roomToon'
import { textileTexture } from './textilePatterns'

const ink = '#241B26'
const peach = '#F8C5A4'

function fillOval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

function paintFace(ctx: CanvasRenderingContext2D, sleeping: boolean) {
  ctx.strokeStyle = ink
  ctx.lineCap = 'round'

  if (sleeping) {
    ctx.lineWidth = 23
    ctx.beginPath()
    ctx.moveTo(56, 86)
    ctx.quadraticCurveTo(78, 53, 111, 77)
    ctx.moveTo(144, 77)
    ctx.quadraticCurveTo(173, 53, 202, 88)
    ctx.stroke()

    for (const x of [83, 173]) {
      fillOval(ctx, x, 141, 18, 10, ink)
      ctx.strokeStyle = peach
      ctx.lineWidth = 16
      ctx.beginPath()
      ctx.moveTo(x - 29, 132)
      ctx.lineTo(x + 29, 132)
      ctx.stroke()
      ctx.strokeStyle = ink
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(x - 29, 138)
      ctx.quadraticCurveTo(x, 145, x + 28, 137)
      ctx.moveTo(x - 12, 124)
      ctx.lineTo(x + 10, 126)
      ctx.stroke()
    }
    fillOval(ctx, 104, 195, 8, 9, '#AB565D')
    return
  }

  // Thick, symmetric Shin-chan brows tucked flush along the upper hood rim.
  ctx.fillStyle = ink
  for (const side of [-1, 1] as const) {
    const x = (dx: number) => 128 + side * dx
    ctx.beginPath()
    ctx.moveTo(x(101), 48)
    ctx.bezierCurveTo(x(90), 20, x(60), 2, x(29), 5)
    ctx.bezierCurveTo(x(16), 7, x(14), 28, x(21), 36)
    ctx.bezierCurveTo(x(29), 43, x(42), 34, x(56), 31)
    ctx.bezierCurveTo(x(68), 31, x(79), 38, x(90), 49)
    ctx.bezierCurveTo(x(94), 52, x(102), 52, x(101), 48)
    ctx.closePath()
    ctx.fill()
  }

  for (const x of [82, 174]) {
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(x - 30, 76)
    ctx.quadraticCurveTo(x, 24, x + 30, 76)
    ctx.stroke()
    fillOval(ctx, x, 100, 23, 25, ink)
    fillOval(ctx, x, 100, 9.5, 10.5, '#FFF6EC')
  }
  fillOval(ctx, 128, 194, 8, 10, '#AB565D')
}

export function createLoungePlushies(parent: Object3D, sofa: Object3D, track: Track, finish: RoomFinish, anisotropy: number) {
  const { group, mesh, oval } = roomModel(track, finish)
  const dark = finish(ink)
  const fabric = (color: string) => finish(color, { emissive: color, emissiveIntensity: 0.2 })
  const printedFabric = (width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
    const map = track(textileTexture(width, height, anisotropy, paint))
    return finish('#FFFFFF', { map, emissiveMap: map, emissive: '#FFFFFF', emissiveIntensity: 0.2 })
  }
  const skin = fabric(peach)
  const beeYellow = fabric('#FBD354')
  const frogGreen = fabric('#AAD13F')
  const cream = fabric('#FFF3DC')

  // Project the embroidery onto the curved front of the face. The back samples plain fabric.
  const faceGeo = track(new SphereGeometry(1, 40, 28))
  const points = faceGeo.getAttribute('position')
  const uv = faceGeo.getAttribute('uv')
  for (let i = 0; i < points.count; i++) {
    if (uv.getX(i) <= 0.5) {
      uv.setXY(i, 0.25 + 0.245 * points.getX(i), 0.5 + 0.49 * points.getY(i))
    }
  }
  const faceMaterial = (sleeping: boolean) => printedFabric(512, 256, ctx => {
    ctx.fillStyle = peach
    ctx.fillRect(0, 0, 512, 256)
    paintFace(ctx, sleeping)
  })
  const awake = faceMaterial(false)
  const asleep = faceMaterial(true)

  const contactMap = track(textileTexture(128, 128, anisotropy, ctx => {
    const shadow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    shadow.addColorStop(0, 'rgba(32, 20, 36, 0.62)')
    shadow.addColorStop(0.62, 'rgba(32, 20, 36, 0.36)')
    shadow.addColorStop(1, 'rgba(32, 20, 36, 0)')
    ctx.fillStyle = shadow
    ctx.fillRect(0, 0, 128, 128)
  }))
  const addPlushShadow = (host: Object3D, w: number, d: number, pos: [number, number, number]) => {
    const plane = mesh(host, track(new PlaneGeometry(w, d)), finish('#FFFFFF', {
      map: contactMap, style: 'flat', transparent: true, depthWrite: false,
    }), pos)
    plane.rotation.x = -Math.PI / 2
    plane.renderOrder = 2
    plane.userData.noOutline = true
  }

  const bee = group(sofa, [-0.54, 0.383, 0.082], 0.13)
  bee.scale.setScalar(0.86)
  bee.name = 'bee-plush'
  addPlushShadow(bee, 0.42, 0.34, [0, 0.005, 0.02])
  const stripedSuit = printedFabric(128, 128, ctx => {
    ctx.fillStyle = '#FBD354'
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = ink
    ctx.fillRect(0, 38, 128, 15)
    ctx.fillRect(0, 65, 128, 16)
  })
  oval(bee, [0.146, 0.146, 0.119], [0, 0.157, 0], stripedSuit).rotation.z = -0.14
  for (const side of [-1, 1]) {
    oval(bee, [0.059, 0.065, 0.076], [side * 0.097, 0.065, 0.101], beeYellow)
    oval(bee, [0.047, 0.087, 0.053], [side * 0.15, 0.188, 0.017], beeYellow).rotation.z = side * 0.42
  }
  const beeHood = group(bee, [0.033, 0.404, 0.001])
  beeHood.rotation.z = -0.22
  oval(beeHood, [0.196, 0.171, 0.149], [0, 0, 0], beeYellow)
  mesh(beeHood, faceGeo, awake, [0, -0.009, 0.085]).scale.set(0.153, 0.135, 0.084)
  for (const side of [-1, 1]) {
    oval(beeHood, [0.012, 0.063, 0.014], [side * 0.114, 0.164, -0.012], dark).rotation.z = -side * 0.47
    oval(beeHood, [0.034, 0.032, 0.031], [side * 0.142, 0.216, -0.012], beeYellow)
  }

  const frog = group(sofa, [0.51, 0.383, 0.078], -0.14)
  frog.scale.setScalar(0.86)
  frog.name = 'frog-plush'
  addPlushShadow(frog, 0.42, 0.34, [0, 0.005, 0.02])
  const frogSole = fabric('#FFD846')
  oval(frog, [0.154, 0.142, 0.121], [0, 0.158, 0], frogGreen)
  const pocket = printedFabric(512, 256, ctx => {
    ctx.fillStyle = '#B4D846'
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = '#7FA935'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(44, 65, 168, 124, 16)
    ctx.stroke()
    ctx.font = 'bold 47px sans-serif'
    const letters = ['L', 'O', 'V', 'E']
    const thread = ['#58A45D', '#EF9295', '#E88C40', '#4B9FCD']
    letters.forEach((letter, index) => {
      ctx.fillStyle = thread[index]
      ctx.fillText(letter, 61 + index * 33, 155)
    })
  })
  const patch = mesh(frog, faceGeo, pocket, [0, 0.17, 0.095])
  patch.scale.set(0.105, 0.078, 0.035)
  patch.userData.noOutline = true
  for (const side of [-1, 1]) {
    oval(frog, [0.061, 0.067, 0.079], [side * 0.108, 0.066, 0.095], frogSole)
    oval(frog, [0.051, 0.089, 0.054], [side * 0.142, 0.201, 0.015], frogGreen).rotation.z = side * 0.52
    oval(frog, [0.038, 0.043, 0.04], [side * 0.17, 0.153, 0.054], skin).rotation.z = side * 0.46
  }
  const frogHood = group(frog, [0, 0.402, 0.008])
  oval(frogHood, [0.197, 0.173, 0.148], [0, 0, 0], frogGreen)
  mesh(frogHood, faceGeo, awake, [0, -0.006, 0.084]).scale.set(0.155, 0.137, 0.083)
  for (const side of [-1, 1]) {
    const x = side * 0.133
    oval(frogHood, [0.049, 0.052, 0.047], [x, 0.153, 0.016], frogGreen)
    oval(frogHood, [0.026, 0.029, 0.013], [x, 0.158, 0.058], cream)
    oval(frogHood, [0.012, 0.013, 0.006], [x - 0.003, 0.161, 0.069], dark)
  }

  const sleepingPlush = group(parent, [0.92, 0.012, -2.64], -0.68)
  sleepingPlush.scale.setScalar(0.66)
  sleepingPlush.name = 'sleeping-plush'
  addPlushShadow(sleepingPlush, 0.72, 1.22, [0, 0.005, -0.14])

  const cuffs = fabric('#84C7B9')
  const pajamas = printedFabric(512, 256, ctx => {
    ctx.fillStyle = '#A1DCD0'
    ctx.fillRect(0, 0, 512, 256)
    fillOval(ctx, 258, 74, 24, 18, '#A5CA59')
    fillOval(ctx, 400, 104, 26, 23, '#A5CA59')
    ctx.fillStyle = '#EE7069'
    ctx.beginPath()
    ctx.moveTo(299, 38)
    ctx.lineTo(342, 69)
    ctx.lineTo(295, 84)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#F0CC69'
    ctx.beginPath()
    ctx.roundRect(34, 123, 42, 31, 9)
    ctx.fill()
  })
  oval(sleepingPlush, [0.177, 0.147, 0.39], [0, 0.146, -0.21], pajamas)
  for (const side of [-1, 1]) {
    oval(sleepingPlush, [0.066, 0.07, 0.11], [side * 0.092, 0.07, -0.55], skin)
    oval(sleepingPlush, [0.068, 0.049, 0.118], [side * 0.096, 0.061, 0.135], cuffs)
    oval(sleepingPlush, [0.06, 0.048, 0.073], [side * 0.098, 0.046, 0.218], skin)
    oval(sleepingPlush, [0.048, 0.055, 0.043], [side * 0.224, 0.186, 0.127], skin)
  }
  const head = group(sleepingPlush, [0, 0.216, 0.089])
  head.rotation.x = -0.24
  oval(head, [0.23, 0.208, 0.182], [0, 0, 0], dark)
  mesh(head, faceGeo, asleep, [0, -0.044, 0.082]).scale.set(0.222, 0.166, 0.126)
}
