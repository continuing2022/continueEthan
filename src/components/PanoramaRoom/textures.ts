import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import type { TimePeriod } from '../../config/roomZones'

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx }
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, anisotropy = 8) {
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = anisotropy
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = RepeatWrapping
    tex.wrapT = RepeatWrapping
    tex.repeat.set(repeatX, repeatY)
  } else {
    tex.wrapS = ClampToEdgeWrapping
    tex.wrapT = ClampToEdgeWrapping
  }
  tex.needsUpdate = true
  return tex
}

// Deterministic pseudo-random for reproducible painterly strokes
function mulberry32(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function createPlasterWallTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(1024, 1024)
  const rand = mulberry32(101)

  const grad = ctx.createLinearGradient(0, 0, 0, 1024)
  grad.addColorStop(0, '#eef2f9')
  grad.addColorStop(0.58, '#e6ebf5')
  grad.addColorStop(0.92, '#dde4f0')
  grad.addColorStop(1, '#d6deec')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 1024)

  // Soft gouache brush washes so walls feel hand-painted rather than sterile CG
  for (let i = 0; i < 220; i++) {
    const x = rand() * 1024
    const y = rand() * 960
    const rx = 45 + rand() * 140
    const ry = 28 + rand() * 90
    const warm = rand() > 0.48
    ctx.fillStyle = warm ? 'rgba(255, 246, 232, 0.045)' : 'rgba(182, 198, 226, 0.045)'
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  // Subtle top picture rail line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.fillRect(0, 86, 1024, 4)
  ctx.fillStyle = 'rgba(130, 148, 182, 0.22)'
  ctx.fillRect(0, 90, 1024, 2)

  // Clean cream-wood baseboard at bottom
  const baseTop = 966
  const baseGrad = ctx.createLinearGradient(0, baseTop, 0, 1024)
  baseGrad.addColorStop(0, '#f8f5ef')
  baseGrad.addColorStop(0.18, '#ede6da')
  baseGrad.addColorStop(1, '#dcd3c4')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, baseTop, 1024, 1024 - baseTop)
  ctx.fillStyle = 'rgba(110, 120, 145, 0.28)'
  ctx.fillRect(0, baseTop - 2, 1024, 2)

  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createOakFloorTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(1024, 1024)
  const rand = mulberry32(202)

  ctx.fillStyle = '#d9b894'
  ctx.fillRect(0, 0, 1024, 1024)

  const rows = 12
  const plankH = 1024 / rows
  for (let r = 0; r < rows; r++) {
    const y = r * plankH
    const offset = (r % 2) * 240 + Math.floor(rand() * 90)
    const cols = 3
    const plankW = 1024 / cols
    for (let c = -1; c <= cols; c++) {
      const x = c * plankW + offset
      const toneShift = (rand() - 0.5) * 14
      const rCol = Math.round(219 + toneShift)
      const gCol = Math.round(184 + toneShift * 0.85)
      const bCol = Math.round(145 + toneShift * 0.7)
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`
      ctx.fillRect(x, y, plankW - 2, plankH - 2)

      // Gentle wood grain lines
      ctx.strokeStyle = 'rgba(156, 114, 74, 0.16)'
      ctx.lineWidth = 1.4
      for (let g = 0; g < 7; g++) {
        const gy = y + 8 + (g / 7) * (plankH - 14) + (rand() - 0.5) * 4
        ctx.beginPath()
        ctx.moveTo(x + 4, gy)
        ctx.bezierCurveTo(
          x + plankW * 0.33,
          gy + (rand() - 0.5) * 5,
          x + plankW * 0.66,
          gy + (rand() - 0.5) * 5,
          x + plankW - 6,
          gy,
        )
        ctx.stroke()
      }

      // Plank seam highlight & shadow
      ctx.fillStyle = 'rgba(122, 86, 52, 0.28)'
      ctx.fillRect(x, y + plankH - 2, plankW, 2)
      ctx.fillRect(x + plankW - 2, y, 2, plankH)
      ctx.fillStyle = 'rgba(255, 243, 224, 0.24)'
      ctx.fillRect(x, y, plankW - 2, 1.5)
    }
  }

  return finalizeTexture(canvas, 3, 3, anisotropy)
}

export function createFluffyRugTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(1024, 1024)
  const rand = mulberry32(303)
  const cx = 512
  const cy = 512
  const radius = 476

  ctx.clearRect(0, 0, 1024, 1024)

  const baseGrad = ctx.createRadialGradient(cx - 36, cy - 28, 30, cx, cy, radius)
  baseGrad.addColorStop(0, '#fffdf9')
  baseGrad.addColorStop(0.62, '#f8f2e8')
  baseGrad.addColorStop(0.89, '#ede3d5')
  baseGrad.addColorStop(0.97, 'rgba(232, 221, 207, 0.88)')
  baseGrad.addColorStop(1, 'rgba(232, 221, 207, 0)')
  ctx.fillStyle = baseGrad
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()

  // Concentric woven plush tufts
  for (let i = 0; i < 3600; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * (radius - 14)
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    const light = rand() > 0.45
    ctx.strokeStyle = light ? 'rgba(255, 255, 255, 0.55)' : 'rgba(206, 192, 174, 0.30)'
    ctx.lineWidth = 2 + rand() * 2.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a + 0.4) * (6 + rand() * 7), y + Math.sin(a + 0.4) * (6 + rand() * 7))
    ctx.stroke()
  }

  // Two warm borders with a running stitch between them.
  ctx.save()
  for (const [r, width, ink] of [[425, 10, '#cebaa2'], [402, 3, '#b48e78'], [384, 5, '#ded1b8']] as const) {
    ctx.strokeStyle = ink
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.setLineDash([3, 6])
  ctx.strokeStyle = '#f5e7d3'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, 425, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Fluffy fringe tufts around the perimeter
  for (let i = 0; i < 320; i++) {
    const a = (i / 320) * Math.PI * 2 + (rand() - 0.5) * 0.015
    const r0 = radius - 22
    const r1 = radius - 3 + rand() * 8
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(252, 247, 239, 0.85)' : 'rgba(225, 213, 198, 0.72)'
    ctx.lineWidth = 4.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.stroke()
  }

  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createPlaidFabricTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(512, 512)
  ctx.fillStyle = '#f6f2e9'
  ctx.fillRect(0, 0, 512, 512)

  const step = 64
  ctx.fillStyle = 'rgba(104, 142, 194, 0.42)'
  for (let i = 0; i < 512; i += step) {
    ctx.fillRect(i, 0, 28, 512)
    ctx.fillRect(0, i, 512, 28)
  }
  ctx.strokeStyle = 'rgba(66, 98, 150, 0.35)'
  ctx.lineWidth = 2
  for (let i = 14; i < 512; i += step) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }
  return finalizeTexture(canvas, 2, 2, anisotropy)
}

export function createCorkboardTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(1024, 512)
  const rand = mulberry32(404)
  const grad = ctx.createLinearGradient(0, 0, 1024, 512)
  grad.addColorStop(0, '#cfa577')
  grad.addColorStop(0.5, '#c79a6b')
  grad.addColorStop(1, '#bd8e5f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 512)

  for (let i = 0; i < 5500; i++) {
    const x = rand() * 1024
    const y = rand() * 512
    const r = 1 + rand() * 3.2
    const pick = rand()
    ctx.fillStyle =
      pick < 0.34
        ? 'rgba(148, 101, 58, 0.24)'
        : pick < 0.68
          ? 'rgba(235, 199, 156, 0.22)'
          : 'rgba(116, 76, 40, 0.16)'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createGlobeTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(1024, 512)
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#78aee0')
  grad.addColorStop(0.5, '#5b95cf')
  grad.addColorStop(1, '#4c82ba')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 512)

  // Stylized warm continents (matching the glowing globe in room.webp)
  ctx.fillStyle = '#ebd094'
  const blobs: Array<[number, number, number, number, number]> = [
    [220, 180, 95, 62, -0.2],
    [285, 310, 56, 92, 0.2],
    [510, 165, 72, 48, 0.1],
    [535, 285, 68, 86, 0.05],
    [690, 185, 130, 74, -0.12],
    [815, 355, 58, 40, 0.2],
  ]
  for (const [x, y, rx, ry, rot] of blobs) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
    ctx.fill()
  }

  // Latitude & longitude graticule lines
  ctx.strokeStyle = 'rgba(255, 248, 225, 0.32)'
  ctx.lineWidth = 1.5
  for (let x = 128; x < 1024; x += 128) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 512)
    ctx.stroke()
  }
  for (let y = 85; y < 512; y += 85) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1024, y)
    ctx.stroke()
  }
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createSoftGlowDotTexture() {
  const { canvas, ctx } = makeCanvas(64, 64)
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30)
  g.addColorStop(0, 'rgba(255, 252, 240, 1)')
  g.addColorStop(0.38, 'rgba(255, 236, 190, 0.62)')
  g.addColorStop(1, 'rgba(255, 230, 175, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return finalizeTexture(canvas, 1, 1, 1)
}

export function createSunbeamStripeTexture(anisotropy = 4) {
  const { canvas, ctx } = makeCanvas(512, 512)
  ctx.clearRect(0, 0, 512, 512)

  // Soft diagonal Venetian blind light bars with feathered edges
  ctx.save()
  ctx.translate(256, 256)
  ctx.rotate(-0.28)
  for (let y = -220; y <= 220; y += 38) {
    const g = ctx.createLinearGradient(0, y, 0, y + 22)
    g.addColorStop(0, 'rgba(255, 255, 255, 0)')
    g.addColorStop(0.25, 'rgba(255, 246, 224, 0.85)')
    g.addColorStop(0.75, 'rgba(255, 246, 224, 0.85)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(-230, y, 460, 22)
  }
  ctx.restore()

  // Radial vignette so the sun patch fades naturally into the room
  ctx.globalCompositeOperation = 'destination-in'
  const mask = ctx.createRadialGradient(256, 256, 40, 256, 256, 248)
  mask.addColorStop(0, 'rgba(255,255,255,1)')
  mask.addColorStop(0.68, 'rgba(255,255,255,0.72)')
  mask.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = mask
  ctx.fillRect(0, 0, 512, 512)
  ctx.globalCompositeOperation = 'source-over'

  return finalizeTexture(canvas, 1, 1, anisotropy)
}

function drawAnimeCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  topColor: string,
  shadowColor: string,
) {
  const puffs: Array<[number, number, number]> = [
    [-95, 18, 52],
    [-48, -14, 68],
    [14, -26, 78],
    [76, -6, 62],
    [122, 20, 46],
    [-12, 22, 64],
    [48, 24, 58],
  ]
  ctx.fillStyle = shadowColor
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath()
    ctx.arc(cx + dx * scale, cy + (dy + 10) * scale, r * scale, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = topColor
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath()
    ctx.arc(cx + dx * scale, cy + dy * scale, r * scale * 0.94, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function createWindowBackdropTexture(period: TimePeriod, anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(2048, 1024)
  const rand = mulberry32(period === 'morning' ? 11 : period === 'afternoon' ? 22 : 33)

  const sky = ctx.createLinearGradient(0, 0, 0, 1024)
  if (period === 'morning') {
    sky.addColorStop(0, '#6ba8dc')
    sky.addColorStop(0.45, '#9ed0f0')
    sky.addColorStop(0.76, '#f6e4cf')
    sky.addColorStop(1, '#fbd6b6')
  } else if (period === 'afternoon') {
    sky.addColorStop(0, '#3d7ec7')
    sky.addColorStop(0.46, '#6ea9e3')
    sky.addColorStop(0.78, '#eccca8')
    sky.addColorStop(1, '#f7be86')
  } else {
    sky.addColorStop(0, '#131d3b')
    sky.addColorStop(0.48, '#23335f')
    sky.addColorStop(0.82, '#3c4a78')
    sky.addColorStop(1, '#535883')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 2048, 1024)

  if (period === 'night') {
    // Twinkling stars & crescent moon
    for (let i = 0; i < 160; i++) {
      const sx = rand() * 2048
      const sy = rand() * 580
      const sr = 0.8 + rand() * 2.1
      ctx.fillStyle = `rgba(255, 248, 224, ${0.35 + rand() * 0.65})`
      ctx.beginPath()
      ctx.arc(sx, sy, sr, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#fff3c9'
    ctx.beginPath()
    ctx.arc(1520, 230, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c2a52'
    ctx.beginPath()
    ctx.arc(1538, 218, 40, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Sun glow & diagonal contrail (echoing the sky art in room.webp!)
    const sunX = period === 'morning' ? 1480 : 1360
    const sunY = period === 'morning' ? 560 : 360
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 380)
    sunGlow.addColorStop(0, 'rgba(255, 250, 232, 0.92)')
    sunGlow.addColorStop(0.32, 'rgba(255, 226, 174, 0.48)')
    sunGlow.addColorStop(1, 'rgba(255, 220, 165, 0)')
    ctx.fillStyle = sunGlow
    ctx.fillRect(0, 0, 2048, 1024)

    ctx.strokeStyle = 'rgba(255, 252, 245, 0.78)'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(420, 470)
    ctx.lineTo(1320, 120)
    ctx.stroke()
  }

  // Painted anime clouds
  if (period === 'morning') {
    drawAnimeCloud(ctx, 480, 390, 1.35, '#fffaf3', '#d7dff0')
    drawAnimeCloud(ctx, 1180, 330, 1.65, '#fff8ee', '#dce0ef')
    drawAnimeCloud(ctx, 1720, 430, 1.15, '#fff5e8', '#e3d7e4')
  } else if (period === 'afternoon') {
    drawAnimeCloud(ctx, 460, 420, 1.5, '#fff7ea', '#c7b8d4')
    drawAnimeCloud(ctx, 1140, 380, 1.85, '#fff3de', '#cfaec4')
    drawAnimeCloud(ctx, 1710, 440, 1.3, '#ffeed4', '#d4b3c0')
  } else {
    drawAnimeCloud(ctx, 560, 430, 1.4, '#3a4a78', '#253158')
    drawAnimeCloud(ctx, 1340, 400, 1.6, '#415180', '#29365e')
  }

  // Far & mid pastel city skyline layers
  const farColor = period === 'morning' ? '#b8c8df' : period === 'afternoon' ? '#b8acc6' : '#242e52'
  const midColor = period === 'morning' ? '#95adc9' : period === 'afternoon' ? '#968fb2' : '#192240'
  const nearColor = period === 'morning' ? '#7993b3' : period === 'afternoon' ? '#7b789d' : '#121933'

  const layers = [
    { baseY: 820, minH: 90, maxH: 230, step: 78, color: farColor, litChance: 0.18 },
    { baseY: 880, minH: 100, maxH: 260, step: 92, color: midColor, litChance: 0.34 },
    { baseY: 960, minH: 110, maxH: 270, step: 110, color: nearColor, litChance: 0.52 },
  ]

  for (const layer of layers) {
    let x = 0
    while (x < 2048) {
      const w = layer.step * (0.72 + rand() * 0.65)
      const h = layer.minH + rand() * (layer.maxH - layer.minH)
      const top = layer.baseY - h
      ctx.fillStyle = layer.color
      ctx.fillRect(x, top, w + 2, 1024 - top)

      // Subtle sunlit edge or cozy lit windows at night
      if (period !== 'night') {
        ctx.fillStyle = period === 'afternoon' ? 'rgba(255, 224, 172, 0.28)' : 'rgba(255, 245, 230, 0.24)'
        ctx.fillRect(x, top, 5, h)
      } else {
        for (let wy = top + 16; wy < 940; wy += 20) {
          for (let wx = x + 10; wx < x + w - 12; wx += 16) {
            if (rand() < layer.litChance) {
              ctx.fillStyle = rand() > 0.2 ? 'rgba(255, 214, 138, 0.82)' : 'rgba(158, 214, 255, 0.65)'
              ctx.fillRect(wx, wy, 8, 10)
            }
          }
        }
      }
      x += w - 4
    }
  }

  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createDeskWoodTexture(anisotropy: number) {
  const { canvas, ctx } = makeCanvas(1024, 512)
  const random = mulberry32(2402)
  ctx.fillStyle = '#c89770'
  ctx.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 850; i++) {
    const y = random() * 530 - 9
    const x = random() * 1220 - 220
    const bend = 3 * Math.sin(y / 30) + 3 * random()
    ctx.strokeStyle = i % 3 ? 'rgba(89,51,35,.12)' : 'rgba(255,225,176,.34)'
    ctx.lineWidth = 0.45 + random() * 1.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + 120, y - bend, x + 260, y + bend * 2, x + 350 + random() * 400, y)
    ctx.stroke()
  }
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createDeskWeaveTexture(kind: 'mat' | 'grille', anisotropy: number) {
  const { canvas, ctx } = makeCanvas(512, 256)
  const isMat = kind === 'mat'
  ctx.fillStyle = isMat ? '#303e4c' : '#644937'
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = isMat ? '#42505e' : '#c9ac83'
  ctx.lineWidth = isMat ? 1 : 2.5
  ctx.beginPath()
  for (let x = -256; x < 520; x += isMat ? 4 : 7) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 256, 256)
    ctx.moveTo(x + 256, 0)
    ctx.lineTo(x, 256)
  }
  ctx.stroke()
  if (isMat) {
    ctx.strokeStyle = '#9c9885'
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.roundRect(5, 5, 502, 246, 12)
    ctx.stroke()
  }
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createDeskDisplayTexture(kind: 'editor' | 'laptop', anisotropy: number) {
  const { canvas, ctx } = makeCanvas(768, 432)
  const bg = ctx.createLinearGradient(0, 0, 768, 432)
  bg.addColorStop(0, '#182d3d')
  bg.addColorStop(1, '#253b4d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 432)
  if (kind === 'editor') {
    ctx.fillStyle = '#12242e'
    ctx.fillRect(0, 0, 112, 432)
    ctx.font = '16px monospace'
    const files = ['studio', '  src', '  room', '  ui', '  index']
    files.forEach((line, i) => {
      ctx.fillStyle = i === 2 ? '#edbd7c' : '#86a7ae'
      ctx.fillText(line, 12, 76 + i * 31)
    })
  } else {
    ctx.fillStyle = '#284854'
    ctx.fillRect(0, 0, 768, 46)
    for (const [i, color] of ['#d29576', '#deba83', '#91b6a1'].entries()) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(23 + 22 * i, 23, 6, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.font = '24px monospace'
    for (const [i, line] of ['$ npm run dev', '  studio / workspace', '  ready in 204 ms', '  > localhost', '$ ▍'].entries()) {
      ctx.fillStyle = i % 2 ? '#a8b9bd' : '#a0dabf'
      ctx.fillText(line, 44, 108 + i * 54)
    }
  }
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

// A seamless column of lines. GPU UV scrolling leaves the file tree and the DOM controls still.
export function createEditorCodeTexture(anisotropy: number) {
  const { canvas, ctx } = makeCanvas(416, 448)
  const lines = ['export const room = {', '  view: "east",', '  objects: [', '    desk, notebook,', '    lamp,', '  ],', '}', '',
    'function evening() {', '  lamp.warm()', '  window.moonrise()', '  return room', '}', '']
  ctx.font = '16px monospace'
  lines.forEach((line, i) => {
    ctx.fillStyle = '#788d94'
    ctx.fillText(String(i + 1), 8, 23 + i * 32)
    ctx.fillStyle = ['#d89c91', '#c0d6b2', '#edc999', '#a1cbd3'][i % 4]
    ctx.fillText(line, 45, 23 + i * 32)
  })
  const texture = finalizeTexture(canvas, 1, 1, anisotropy)
  texture.wrapT = RepeatWrapping
  texture.repeat.y = 0.7
  texture.offset.y = 0.3
  return texture
}

export function createDeskPageTexture(side: 'left' | 'right', anisotropy: number) {
  const { canvas, ctx } = makeCanvas(256, 352)
  ctx.fillStyle = '#f6e8ca'
  ctx.fillRect(0, 0, 256, 352)
  ctx.fillStyle = '#694e3e'
  ctx.font = 'italic 26px Georgia, serif'
  ctx.fillText(side === 'left' ? 'Field notes' : 'Botanical study', 19, 47)
  ctx.font = '15px Georgia, serif'
  const lines = ['At the window, a small', 'garden follows the sun.', 'Each leaf holds a trace', 'of the morning light.']
  for (let i = 0; i < (side === 'left' ? 12 : 3); i++) {
    ctx.fillText(lines[i % 4], 20, 80 + 16 * i + Math.floor(i / 4) * 10)
  }
  if (side === 'right') {
    ctx.strokeStyle = '#596954'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(86, 290)
    ctx.quadraticCurveTo(130, 228, 151, 137)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const x = 98 + 9 * i
      const y = 265 - 21 * i
      const dir = i % 2 ? -1 : 1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 9 * dir, y - 38, x + 41 * dir, y - 43)
      ctx.quadraticCurveTo(x + 34 * dir, y - 10, x, y)
      ctx.stroke()
    }
  }
  ctx.fillText(side === 'left' ? '24' : '25', 116, 333)
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createLatteTexture(anisotropy: number) {
  const { canvas, ctx } = makeCanvas(192, 192)
  const crema = ctx.createRadialGradient(90, 86, 16, 96, 96, 96)
  crema.addColorStop(0, '#ac693c')
  crema.addColorStop(0.83, '#995731')
  crema.addColorStop(1, '#dfab75')
  ctx.fillStyle = crema
  ctx.fillRect(0, 0, 192, 192)
  ctx.fillStyle = '#f7dfb9'
  for (let i = 0; i < 6; i++) {
    const y = 62 + i * 11
    const width = 32 - i * 3.7
    for (const sign of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(96 + sign * width / 2, y, width * 0.72, 5, sign * -0.45, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.fillRect(94, 58, 3, 78)
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

/** One seamless tile, sampled across cloth upholstery, wickerwork or a knitted throw. */
export function createFurnitureTextile(kind: 'linen' | 'wicker' | 'knit', anisotropy: number) {
  const { canvas, ctx } = makeCanvas(256, 256)
  const random = mulberry32(953)
  ctx.fillStyle = { linen: '#ece7df', wicker: '#96714b', knit: '#ecd8b6' }[kind]
  ctx.fillRect(0, 0, 256, 256)
  if (kind === 'knit') {
    for (let y = -10; y < 270; y += 10) {
      for (let x = -4; x < 258; x += 8) {
        ctx.strokeStyle = Math.floor(y / 10) % 12 < 2 ? '#ac7260' : '#c9ad87'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x, y + 5, x + 4, y + 8)
        ctx.quadraticCurveTo(x + 8, y + 3, x + 8, y - 1)
        ctx.stroke()
      }
    }
  } else {
    const spacing = kind === 'wicker' ? 8 : 3
    for (let y = 0; y < 256; y += spacing) {
      for (let x = 0; x < 256; x += spacing) {
        ctx.fillStyle = random() < 0.5 ? 'rgba(255,245,214,.35)' : 'rgba(73,47,39,.16)'
        const horizontal = ((x + y) / spacing) % 2 === 0
        ctx.fillRect(x, y, horizontal ? spacing : spacing * 0.62, horizontal ? spacing * 0.62 : spacing)
      }
    }
  }
  return finalizeTexture(canvas, kind === 'wicker' ? 2 : 3, 2, anisotropy)
}

export function createArtPrint(kind: 'sun' | 'garden' | 'board', anisotropy: number) {
  const { canvas, ctx } = makeCanvas(384, 512)
  ctx.fillStyle = kind === 'board' ? '#427571' : '#f2e8d4'
  ctx.fillRect(0, 0, 384, 512)
  ctx.save()
  ctx.beginPath()
  ctx.rect(22, 24, 340, 452)
  ctx.clip()
  if (kind === 'sun') {
    ctx.fillStyle = '#e2ae7f'
    ctx.fillRect(22, 24, 340, 452)
    ctx.fillStyle = '#f9e0ad'
    ctx.beginPath()
    ctx.arc(250, 168, 73, 0, Math.PI * 2)
    ctx.fill()
    for (const [i, hue] of ['#b9684e', '#496e6c', '#344f5a'].entries()) {
      ctx.fillStyle = hue
      ctx.beginPath()
      ctx.moveTo(-40, 240 + 78 * i)
      ctx.bezierCurveTo(115, 125 + 80 * i, 235, 435 - 33 * i, 420, 244 + 57 * i)
      ctx.lineTo(420, 500)
      ctx.lineTo(0, 500)
      ctx.fill()
    }
  } else if (kind === 'garden') {
    ctx.strokeStyle = '#486457'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(99, 480)
    ctx.quadraticCurveTo(165, 288, 267, 74)
    ctx.stroke()
    for (let i = 0; i < 8; i++) {
      const sign = i % 2 ? -1 : 1
      ctx.fillStyle = ['#809688', '#4d7066', '#b58756'][i % 3]
      ctx.beginPath()
      ctx.ellipse(120 + 17 * i + sign * 34, 393 - 41 * i, 57, 19, -sign * 0.83, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.rotate(-0.34)
    for (const [i, hue] of ['#eccb95', '#cf7a57', '#e6a766', '#243e49'].entries()) {
      ctx.fillStyle = hue
      ctx.fillRect(58 + i * 26, -50, 22, 700)
    }
  }
  ctx.restore()
  return finalizeTexture(canvas, 1, 1, anisotropy)
}

export function createContactShadowTexture() {
  const { canvas, ctx } = makeCanvas(128, 128)
  const shadow = ctx.createRadialGradient(64, 64, 0, 64, 64, 63)
  shadow.addColorStop(0, 'rgba(255,255,255,1)')
  shadow.addColorStop(0.38, 'rgba(255,255,255,0.83)')
  shadow.addColorStop(0.72, 'rgba(255,255,255,0.29)')
  shadow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = shadow
  ctx.fillRect(0, 0, 128, 128)
  return finalizeTexture(canvas, 1, 1, 1)
}
