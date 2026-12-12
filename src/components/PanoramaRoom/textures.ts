import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import type { TimePeriod } from '../../config/roomZones'
import { roomPalette } from './roomPalette'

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

export function createWallpaperTexture(anisotropy: number) {
  const { canvas, ctx } = makeCanvas(512, 512)
  ctx.fillStyle = roomPalette.wall
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = roomPalette.wallpaperDot
  ctx.beginPath()
  ctx.ellipse(256, 256, 44, 40, -0.18, 0, 2 * Math.PI)
  ctx.fill()
  const texture = finalizeTexture(canvas, 1, 1, anisotropy)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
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

// One continuous floor across the room. Stagger end joints and keep grain in each plank.
export function createFloorTexture(anisotropy: number) {
  const { canvas, ctx } = makeCanvas(1024, 1024)
  const random = mulberry32(489)
  for (let row = 0; row < 8; row++) {
    const y = row * 128
    const offset = (row * 317) % 512
    for (let x = offset - 512; x < 1024; x += 512) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, 512, 128)
      ctx.clip()
      ctx.fillStyle = roomPalette.floor
      ctx.fillRect(x, y, 512, 128)
      ctx.fillStyle = `rgba(168,99,47,${0.08 * random()})`
      ctx.fillRect(x, y, 512, 128)
      for (let i = 0; i < 22; i++) {
        const start = x - 100 + random() * 420
        const base = y + random() * 128
        const wave = 8 * random()
        ctx.strokeStyle = i % 2 ? 'rgba(255,245,202,.20)' : 'rgba(142,74,34,.095)'
        ctx.lineWidth = 0.7 + random() * 1.1
        ctx.beginPath()
        ctx.moveTo(start, base)
        ctx.bezierCurveTo(start + 55, base - wave, start + 114, base + wave, start + 200 + 160 * random(), base)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(134,75,36,.32)'
      ctx.fillRect(x, y, 512, 1.6)
      ctx.fillRect(x, y, 1.55, 128)
      ctx.fillStyle = 'rgba(255,245,212,.5)'
      ctx.fillRect(x, y + 2, 512, 1.1)
      ctx.restore()
    }
  }
  return finalizeTexture(canvas, 3, 3, anisotropy)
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
    sky.addColorStop(0, '#2F7FD6')
    sky.addColorStop(0.42, '#6FB6EE')
    sky.addColorStop(0.75, '#C9E6F7')
    sky.addColorStop(1, '#FCEBD6')
  } else if (period === 'afternoon') {
    // Shinkai dusk / golden-hour gradient: twilight indigo-violet zenith into coral-rose & glowing amber horizon
    sky.addColorStop(0, '#3B4E8A')
    sky.addColorStop(0.28, '#6F72A8')
    sky.addColorStop(0.54, '#C88386')
    sky.addColorStop(0.78, '#F6A364')
    sky.addColorStop(1, '#FFD78F')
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
  } else if (period === 'morning') {
    const sunX = 1480
    const sunY = 540
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 380)
    sunGlow.addColorStop(0, 'rgba(255, 250, 232, 0.92)')
    sunGlow.addColorStop(0.32, 'rgba(255, 226, 174, 0.48)')
    sunGlow.addColorStop(1, 'rgba(255, 220, 165, 0)')
    ctx.fillStyle = sunGlow
    ctx.fillRect(0, 0, 2048, 1024)
  } else {
    // Low setting golden-hour sun near the dusk skyline
    const sunX = 1280
    const sunY = 635
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 24, sunX, sunY, 560)
    sunGlow.addColorStop(0, 'rgba(255, 246, 208, 0.98)')
    sunGlow.addColorStop(0.22, 'rgba(255, 192, 112, 0.72)')
    sunGlow.addColorStop(0.55, 'rgba(246, 132, 98, 0.32)')
    sunGlow.addColorStop(1, 'rgba(210, 104, 112, 0)')
    ctx.fillStyle = sunGlow
    ctx.fillRect(0, 0, 2048, 1024)

    // Crisp glowing solar disc above the distant rooftops
    ctx.fillStyle = 'rgba(255, 248, 220, 0.92)'
    ctx.beginPath()
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2)
    ctx.fill()

    // Diagonal Shinkai contrail catching sunset gold
    const trail = ctx.createLinearGradient(420, 560, 1180, 210)
    trail.addColorStop(0, 'rgba(255, 214, 158, 0)')
    trail.addColorStop(0.45, 'rgba(255, 226, 182, 0.55)')
    trail.addColorStop(1, 'rgba(255, 240, 214, 0.82)')
    ctx.strokeStyle = trail
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(420, 560)
    ctx.quadraticCurveTo(820, 385, 1180, 210)
    ctx.stroke()
  }

  // Painted anime clouds
  if (period === 'morning') {
    drawAnimeCloud(ctx, 480, 390, 1.35, '#fffaf3', '#d7dff0')
    drawAnimeCloud(ctx, 1180, 470, 2.4, '#FFFFFF', '#C8D8EE')
    drawAnimeCloud(ctx, 1150, 340, 1.7, '#FFFFFF', '#D2DFF2')
    drawAnimeCloud(ctx, 1720, 430, 1.15, '#fff5e8', '#e3d7e4')
  } else if (period === 'afternoon') {
    drawAnimeCloud(ctx, 1120, 540, 2.5, '#FFD9A6', '#8E739B')
    drawAnimeCloud(ctx, 1050, 395, 1.9, '#FFE6BE', '#9B7FA5')
    drawAnimeCloud(ctx, 410, 450, 1.3, '#FFCFA0', '#846D96')
    drawAnimeCloud(ctx, 1760, 485, 1.1, '#FFD2A4', '#8B7299')
  } else {
    drawAnimeCloud(ctx, 560, 430, 1.4, '#3a4a78', '#253158')
    drawAnimeCloud(ctx, 1340, 400, 1.6, '#415180', '#29365e')
  }

  // Far & mid city skyline layers
  const farColor = period === 'morning' ? '#B7D3EE' : period === 'afternoon' ? '#95779B' : '#242e52'
  const midColor = period === 'morning' ? '#8FB5DC' : period === 'afternoon' ? '#6E5A82' : '#192240'
  const nearColor = period === 'morning' ? '#6C93C2' : period === 'afternoon' ? '#4B3E64' : '#121933'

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

      if (period === 'morning') {
        ctx.fillStyle = 'rgba(255, 245, 230, 0.24)'
        ctx.fillRect(x, top, 5, h)
      } else if (period === 'afternoon') {
        // Golden sunset rim light on building edges + early dusk lit windows
        ctx.fillStyle = 'rgba(255, 186, 108, 0.5)'
        ctx.fillRect(x, top, 6, h)
        ctx.fillRect(x, top, w, 3)
        for (let wy = top + 18; wy < 940; wy += 22) {
          for (let wx = x + 12; wx < x + w - 12; wx += 18) {
            if (rand() < layer.litChance * 0.42) {
              ctx.fillStyle = 'rgba(255, 214, 140, 0.72)'
              ctx.fillRect(wx, wy, 7, 9)
            }
          }
        }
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

export function createLaptopScreenTexture(anisotropy = 8) {
  const { canvas, ctx } = makeCanvas(512, 320)
  const bg = ctx.createLinearGradient(0, 0, 512, 320)
  bg.addColorStop(0, '#1e2533')
  bg.addColorStop(1, '#262d3d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 320)

  // Top title bar
  ctx.fillStyle = '#181e2a'
  ctx.fillRect(0, 0, 512, 28)
  const dots = ['#e58b7b', '#e8be6b', '#7ab88f']
  dots.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(20 + i * 16, 14, 4.5, 0, Math.PI * 2)
    ctx.fill()
  })

  // Left sidebar
  ctx.fillStyle = '#1a202c'
  ctx.fillRect(0, 28, 86, 292)
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i === 2 ? 'rgba(255, 190, 118, 0.28)' : 'rgba(180, 198, 224, 0.16)'
    ctx.fillRect(14, 46 + i * 24, 44 + (i % 3) * 10, 8)
  }

  // Stylized warm syntax-highlighted code lines
  const palette = ['#ffb870', '#85c8e8', '#9fd3a6', '#e6c78a', '#d799b5']
  const rows = [140, 210, 175, 95, 235, 190, 120, 220, 160, 130]
  rows.forEach((len, idx) => {
    const y = 48 + idx * 20
    const indent = idx % 4 === 0 ? 0 : idx % 3 === 0 ? 20 : 36
    ctx.fillStyle = palette[idx % palette.length]
    ctx.fillRect(108 + indent, y, Math.min(82, len * 0.42), 7)
    ctx.fillStyle = 'rgba(232, 238, 248, 0.7)'
    ctx.fillRect(108 + indent + Math.min(82, len * 0.42) + 10, y, len * 0.55, 7)
  })

  // Bottom warm lo-fi audio visualizer strip
  ctx.fillStyle = 'rgba(255, 180, 98, 0.14)'
  ctx.fillRect(104, 266, 384, 36)
  for (let i = 0; i < 28; i++) {
    const bh = 8 + Math.abs(Math.sin(i * 0.65)) * 20
    ctx.fillStyle = i % 3 === 0 ? '#ffb86b' : '#7ec2b8'
    ctx.fillRect(118 + i * 13, 295 - bh, 7, bh)
  }

  return finalizeTexture(canvas, 1, 1, anisotropy)
}
