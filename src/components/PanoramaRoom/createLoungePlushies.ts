import { PlaneGeometry, SphereGeometry, type Object3D } from 'three'
import { roomModel, type Track } from './roomModel'
import type { RoomFinish } from './roomToon'
import { textileTexture } from './textilePatterns'

const ink = '#241B26'
const peach = '#F8C5A4'
const plushPeach = '#FAD4BA'
const plushHair = '#1E1A23'
const mintBase = '#BCECE0'
const mintCuff = '#A2DEC9'

function fillOval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  rotation = 0,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2)
  ctx.fill()
}

function paintAwakeFace(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = ink
  ctx.lineCap = 'round'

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

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Unified mochi-shaped plush head with seamless azimuthal UV centered on the front (+Z).
 * The single UV pole sits at the dead-back (-Z), hidden inside the pajama neck.
 */
function createSleepingHeadGeo() {
  const geo = new SphereGeometry(1, 56, 40)
  geo.rotateX(Math.PI / 2)
  const pos = geo.getAttribute('position')
  const uv = geo.getAttribute('uv')

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i)
    const uy = pos.getY(i)
    const uz = pos.getZ(i)

    const theta = Math.acos(Math.max(-1, Math.min(1, uz)))
    const r = (theta / Math.PI) * 0.48
    const len = Math.hypot(ux, uy)
    const u = len > 1e-6 ? 0.5 + r * (ux / len) : 0.5
    const v = len > 1e-6 ? 0.5 + r * (uy / len) : 0.5
    uv.setXY(i, u, v)

    // Wide plush cheeks tapering softly toward the black hair dome, resting flat over the paws.
    const cheekPuff = 1 + 0.12 * Math.exp(-(((uy + 0.28) / 0.42) ** 2)) * smoothstep(-0.35, 0.35, uz)
    const crownTaper = uy > 0.18 ? 1 - 0.08 * Math.pow((uy - 0.18) / 0.82, 1.5) : 1
    const yFlat = uy < -0.52 ? -0.52 + (uy + 0.52) * 0.56 : uy
    const snoutFull = 0.045 * smoothstep(0.18, -0.35, uy) * Math.max(0, uz)

    pos.setXYZ(
      i,
      ux * 0.258 * cheekPuff * crownTaper,
      yFlat * 0.204,
      (uz + snoutFull) * 0.214,
    )
  }

  pos.needsUpdate = true
  uv.needsUpdate = true
  geo.computeVertexNormals()
  return geo
}

/**
 * Plump bolster-capsule pajama torso with a subtle shirt/pants waist pinch and flat resting belly.
 * Built-in seam sits hidden on the bottom belly (-Y); u=0.25 is camera-facing +X flank, u=0.5 is top spine.
 */
function createBolsterBodyGeo() {
  const geo = new SphereGeometry(1, 56, 40)
  geo.rotateX(Math.PI / 2)
  geo.rotateZ(Math.PI / 2)
  const pos = geo.getAttribute('position')

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i)
    const uy = pos.getY(i)
    const uz = pos.getZ(i)

    const r0 = Math.hypot(ux, uy)
    const absZ = Math.min(1, Math.abs(uz))
    const capsule = Math.pow(Math.max(0, 1 - Math.pow(absZ, 3.4)), 0.46)
    const waistPinch = 1 - 0.055 * Math.exp(-(((uz + 0.18) / 0.13) ** 2))
    const fullness = 1 + 0.035 * Math.sin((uz + 0.18) * Math.PI * 0.72)
    const radialScale = r0 > 1e-5 ? (capsule * waistPinch * fullness) / r0 : 0

    const x = ux * radialScale * 0.206
    const yUnit = uy * radialScale
    const yFlat = yUnit < -0.26 ? -0.26 + (yUnit + 0.26) * 0.7 : yUnit
    const y = yFlat * 0.174
    const z = uz * 0.435

    pos.setXYZ(i, x, y, z)
  }

  pos.needsUpdate = true
  geo.computeVertexNormals()
  return geo
}

function paintSleepingHead(ctx: CanvasRenderingContext2D) {
  const S = 1024
  ctx.fillStyle = plushPeach
  ctx.fillRect(0, 0, S, S)

  // Soft pillowy cheek warmth so the plush face reads gentle and cozy against the rug.
  for (const cx of [394, 630]) {
    const blush = ctx.createRadialGradient(cx, 542, 8, cx, 542, 76)
    blush.addColorStop(0, 'rgba(240, 136, 126, 0.22)')
    blush.addColorStop(1, 'rgba(240, 136, 126, 0)')
    ctx.fillStyle = blush
    ctx.fillRect(cx - 80, 462, 160, 160)
  }

  // Seamless velvet black hair cap curving across the forehead, behind the ears, and over the crown/back.
  ctx.fillStyle = plushHair
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(S, 0)
  ctx.lineTo(S, 675)
  ctx.bezierCurveTo(855, 650, 770, 586, 728, 520)
  ctx.bezierCurveTo(695, 468, 654, 422, 600, 412)
  ctx.bezierCurveTo(552, 404, 472, 404, 424, 412)
  ctx.bezierCurveTo(370, 422, 329, 468, 296, 520)
  ctx.bezierCurveTo(254, 586, 169, 650, 0, 675)
  ctx.closePath()
  ctx.fill()

  // Subtle plush velvet crown highlight and center seam line along the top of the hair.
  const sheen = ctx.createRadialGradient(512, 265, 20, 512, 265, 210)
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)')
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sheen
  ctx.fillRect(260, 40, 504, 380)

  ctx.strokeStyle = 'rgba(10, 8, 14, 0.5)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(512, 408)
  ctx.lineTo(512, 120)
  ctx.stroke()

  // Chunky arched plush Shin-chan eyebrows tucked snugly below the forehead hairline.
  ctx.fillStyle = '#18141D'
  for (const side of [-1, 1] as const) {
    const px = (dx: number) => 512 + side * dx
    ctx.beginPath()
    ctx.moveTo(px(110), 462)
    ctx.bezierCurveTo(px(118), 450, px(102), 426, px(76), 416)
    ctx.bezierCurveTo(px(53), 408, px(28), 424, px(17), 445)
    ctx.bezierCurveTo(px(10), 458, px(22), 475, px(36), 471)
    ctx.bezierCurveTo(px(50), 467, px(59), 451, px(72), 451)
    ctx.bezierCurveTo(px(85), 451, px(91), 467, px(101), 471)
    ctx.bezierCurveTo(px(108), 473, px(113), 468, px(110), 462)
    ctx.closePath()
    ctx.fill()
  }

  // Classic lazy half-open sleepy eyes: double-eyelid crease + long lash line + bold half-moon black pupil.
  for (const side of [-1, 1] as const) {
    const ex = 512 + side * 66
    const ey = 496

    // Bold half-oval black pupil peeking clearly below the flat upper eyelid line.
    ctx.save()
    ctx.beginPath()
    ctx.rect(ex - 36, ey, 72, 36)
    ctx.clip()
    fillOval(ctx, ex, ey, 23, 19.5, '#19141E')
    ctx.restore()

    // Long slightly relaxed upper eyelid / lash line extending cleanly past the pupil.
    ctx.strokeStyle = '#19141E'
    ctx.lineCap = 'round'
    ctx.lineWidth = 5.4
    ctx.beginPath()
    ctx.moveTo(ex - side * 39, ey + 1.5)
    ctx.quadraticCurveTo(ex, ey - 1, ex + side * 47, ey + 1)
    ctx.stroke()

    // Short double-eyelid crease line centered right above the pupil.
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(ex - 16, ey - 15)
    ctx.quadraticCurveTo(ex, ey - 16.5, ex + 16, ey - 15)
    ctx.stroke()
  }

  // Cute tiny upright reddish-brown embroidered "o" mouth positioned low on the chubby snout.
  fillOval(ctx, 512, 576, 11.5, 13.5, '#96403B')
  ctx.strokeStyle = '#6D2926'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.ellipse(512, 576, 11.5, 13.5, 0, 0, Math.PI * 2)
  ctx.stroke()
}

function paintPajamas(ctx: CanvasRenderingContext2D) {
  const W = 1024
  const H = 512

  // Fresh pastel mint base fabric matching the real bolster plushie.
  ctx.fillStyle = mintBase
  ctx.fillRect(0, 0, W, H)

  // Subtle pale-mint top spine panel & soft plush seam running along the back.
  ctx.fillStyle = '#D0F4EA'
  ctx.fillRect(468, 0, 118, H)
  ctx.strokeStyle = 'rgba(130, 194, 176, 0.36)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(468, 0)
  ctx.lineTo(468, H)
  ctx.moveTo(586, 0)
  ctx.lineTo(586, H)
  ctx.stroke()

  // Waistline seam dividing pajama shirt (top) and pajama pants (bottom).
  const waistY = 304
  ctx.fillStyle = 'rgba(116, 178, 162, 0.2)'
  ctx.fillRect(0, waistY - 4, W, 9)
  ctx.strokeStyle = '#7FBCA9'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.moveTo(0, waistY)
  ctx.lineTo(W, waistY)
  ctx.stroke()

  // Rear gathered pant-cuff border band near the back feet.
  ctx.fillStyle = mintCuff
  ctx.fillRect(0, 452, W, 60)
  ctx.strokeStyle = '#7FBCA9'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(0, 452)
  ctx.lineTo(W, 452)
  ctx.stroke()

  const drawTriangle = (cx: number, cy: number, size: number, angle: number) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(0, -size * 0.64)
    ctx.lineTo(size * 0.62, size * 0.46)
    ctx.lineTo(-size * 0.62, size * 0.46)
    ctx.closePath()
    ctx.fillStyle = '#F25A4C'
    ctx.fill()
    ctx.strokeStyle = '#AD3F35'
    ctx.lineWidth = 2.6
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.restore()
  }

  const drawGreenOval = (cx: number, cy: number, rx: number, ry: number, angle = 0) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#84C83C'
    ctx.fill()
    ctx.strokeStyle = '#558A24'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.restore()
  }

  const drawYellowSquare = (cx: number, cy: number, w: number, h: number, angle = 0) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, 10)
    ctx.fillStyle = '#F7CF45'
    ctx.fill()
    ctx.strokeStyle = '#B89020'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.restore()
  }

  // Hero camera-facing flank (u=0.20..0.50 -> cx=200..512), matching reference photo layout:
  // Prominent coral-red triangle on the upper-side shirt, lime-green oval beside/below it,
  // green shoulder accent near the arm, large lime-green oval & yellow shape on the pants.
  drawTriangle(412, 192, 80, -0.45)
  drawGreenOval(282, 220, 44, 34, 0.24)
  drawGreenOval(198, 128, 40, 32, -0.18)
  drawYellowSquare(496, 112, 56, 42, 0.22)

  // Hero pajama pants behind the waist seam.
  drawGreenOval(416, 378, 56, 48, 0.14)
  drawYellowSquare(264, 376, 62, 46, -0.18)
  drawYellowSquare(468, 434, 52, 34, 0.14)

  // Far flank (u=0.58..0.85 -> cx=590..870) so the plushie reads cleanly from every side of the room.
  drawTriangle(668, 198, 74, 0.3)
  drawYellowSquare(778, 224, 62, 48, -0.18)
  drawGreenOval(830, 124, 38, 30, 0.15)
  drawTriangle(664, 378, 72, -0.25)
  drawGreenOval(784, 374, 50, 42, -0.15)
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
  const sleepingSkin = fabric(plushPeach)
  const sleepingSleeve = fabric(mintBase)
  const sleepingCuff = fabric(mintCuff)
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
  const awake = printedFabric(512, 256, ctx => {
    ctx.fillStyle = peach
    ctx.fillRect(0, 0, 512, 256)
    paintAwakeFace(ctx)
  })

  const contactMap = track(textileTexture(128, 128, anisotropy, ctx => {
    const shadow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    shadow.addColorStop(0, 'rgba(32, 20, 36, 0.62)')
    shadow.addColorStop(0.62, 'rgba(32, 20, 36, 0.36)')
    shadow.addColorStop(1, 'rgba(32, 20, 36, 0)')
    ctx.fillStyle = shadow
    ctx.fillRect(0, 0, 128, 128)
  }))
  const softContactMap = track(textileTexture(128, 128, anisotropy, ctx => {
    const shadow = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
    shadow.addColorStop(0, 'rgba(32, 20, 36, 0.42)')
    shadow.addColorStop(0.58, 'rgba(32, 20, 36, 0.2)')
    shadow.addColorStop(1, 'rgba(32, 20, 36, 0)')
    ctx.fillStyle = shadow
    ctx.fillRect(0, 0, 128, 128)
  }))
  const addPlushShadow = (host: Object3D, w: number, d: number, pos: [number, number, number], map = contactMap) => {
    const plane = mesh(host, track(new PlaneGeometry(w, d)), finish('#FFFFFF', {
      map, style: 'flat', transparent: true, depthWrite: false,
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

  // Lying Shin-chan bolster plushie angled in a 3/4 hero pose fully inside the rug, clear of sofa and dock.
  const sleepingPlush = group(parent, [0.83, 0.012, -2.53], -1.52)
  sleepingPlush.scale.setScalar(0.56)
  sleepingPlush.name = 'sleeping-plush'
  addPlushShadow(sleepingPlush, 0.68, 1.36, [0, 0.004, -0.2], softContactMap)

  const sleepingHeadGeo = track(createSleepingHeadGeo())
  const sleepingHeadMat = printedFabric(1024, 1024, paintSleepingHead)
  const bolsterGeo = track(createBolsterBodyGeo())
  const pajamasMat = printedFabric(1024, 512, paintPajamas)

  // Long, plump mint-green pajama bolster body.
  mesh(sleepingPlush, bolsterGeo, pajamasMat, [0, 0.156, -0.25])

  for (const side of [-1, 1] as const) {
    // Plump mint pajama sleeves curving forward under the cheeks with gathered cuffs & mitten paws.
    const sleeve = oval(sleepingPlush, [0.07, 0.054, 0.15], [side * 0.152, 0.066, 0.064], sleepingSleeve)
    sleeve.rotation.y = -side * 0.34
    sleeve.rotation.x = 0.05

    const wristCuff = oval(sleepingPlush, [0.065, 0.049, 0.038], [side * 0.114, 0.052, 0.188], sleepingCuff)
    wristCuff.rotation.y = -side * 0.22

    const paw = oval(sleepingPlush, [0.072, 0.044, 0.082], [side * 0.098, 0.042, 0.262], sleepingSkin)
    paw.rotation.y = -side * 0.14

    // Rear gathered pajama pant cuffs and plump rounded back feet peeking out.
    const pantCuff = oval(sleepingPlush, [0.072, 0.058, 0.044], [side * 0.096, 0.068, -0.618], sleepingCuff)
    pantCuff.rotation.y = side * 0.14

    const foot = oval(sleepingPlush, [0.068, 0.05, 0.09], [side * 0.104, 0.051, -0.688], sleepingSkin)
    foot.rotation.y = side * 0.22
  }

  // Unified sculpted mochi head resting snugly over the front paws, turned softly toward the viewer.
  const head = group(sleepingPlush, [0, 0.208, 0.138], 0.36)
  head.rotation.order = 'YXZ'
  head.rotation.x = -0.17
  head.rotation.z = 0.075
  mesh(head, sleepingHeadGeo, sleepingHeadMat, [0, 0, 0])
  for (const side of [-1, 1] as const) {
    const ear = oval(head, [0.048, 0.054, 0.042], [side * 0.258, -0.022, 0.024], sleepingSkin)
    ear.rotation.y = -side * 0.24
    ear.rotation.z = -side * 0.12
  }
}
