import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  CanvasTexture,
} from 'three'
import { lifeTuning } from './params'

function canvas(width: number, height: number) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return { el, ctx: el.getContext('2d')! }
}

function publish(el: HTMLCanvasElement, anisotropy: number, repeat = false) {
  const tex = new CanvasTexture(el)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = anisotropy
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping
  tex.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

/** White ball with dark seams, tinted by the material color. */
export function createBallSeamTexture(anisotropy: number) {
  const { el, ctx } = canvas(256, 128)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 256, 128)
  ctx.strokeStyle = '#241c18'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 64)
  ctx.lineTo(256, 64)
  ctx.moveTo(128, 0)
  ctx.bezierCurveTo(96, 36, 96, 92, 128, 128)
  ctx.moveTo(40, 0)
  ctx.bezierCurveTo(70, 40, 24, 88, 58, 128)
  ctx.moveTo(216, 0)
  ctx.bezierCurveTo(186, 40, 232, 88, 198, 128)
  ctx.stroke()
  ctx.fillStyle = 'rgba(0,0,0,0.06)'
  ctx.fillRect(0, 0, 256, 14)
  ctx.fillRect(0, 114, 256, 14)
  return publish(el, anisotropy)
}

export function createNetTexture(anisotropy: number) {
  const { el, ctx } = canvas(128, 128)
  ctx.fillStyle = '#f7f1e6'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = 'rgba(90, 72, 54, 0.55)'
  ctx.lineWidth = 3
  for (let x = 8; x < 128; x += 16) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 6, 128)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(90, 72, 54, 0.28)'
  for (let y = 18; y < 128; y += 22) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(128, y + 4)
    ctx.stroke()
  }
  return publish(el, anisotropy)
}

export function createSkateTexture(variant: number, anisotropy: number) {
  const { el, ctx } = canvas(256, 128)
  const palettes = [
    ['#e7dcc8', '#31425f', '#8d735c'],
    ['#e4e0d4', '#5e6b58', '#c4b49a'],
    ['#efe6dc', '#6e5a62', '#3e4654'],
  ]
  const [paper, ink, clay] = palettes[variant % palettes.length]
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 256, 128)
  ctx.fillStyle = ink
  if (variant % 3 === 0) {
    ctx.beginPath()
    ctx.arc(70, 64, 36, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = clay
    ctx.fillRect(140, 28, 78, 18)
    ctx.fillRect(150, 54, 58, 18)
    ctx.fillRect(160, 80, 40, 18)
  } else if (variant % 3 === 1) {
    ctx.beginPath()
    ctx.moveTo(40, 100)
    ctx.lineTo(120, 24)
    ctx.lineTo(150, 100)
    ctx.fill()
    ctx.fillStyle = clay
    ctx.fillRect(168, 36, 52, 52)
  } else {
    for (let i = 0; i < 4; i++) ctx.fillRect(28 + i * 34, 22, 16, 84)
    ctx.fillStyle = clay
    ctx.beginPath()
    ctx.arc(196, 64, 28, 0, Math.PI * 2)
    ctx.fill()
  }
  return publish(el, anisotropy)
}

export function createStickerTexture(anisotropy: number) {
  const { el, ctx } = canvas(256, 128)
  ctx.fillStyle = '#d7c4a4'
  ctx.fillRect(0, 0, 256, 128)
  const dots: Array<[number, number, string, number]> = [
    [48, 46, '#31425f', 16],
    [96, 78, '#8d735c', 12],
    [150, 40, '#5e6b58', 18],
    [200, 80, '#6e5a62', 14],
    [70, 96, '#3e4654', 8],
  ]
  for (const [x, y, color, r] of dots) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#31425f'
  ctx.lineWidth = 3
  ctx.strokeRect(168, 58, 28, 22)
  return publish(el, anisotropy)
}

export function createJerseyTexture(anisotropy: number) {
  const { el, ctx } = canvas(256, 320)
  ctx.fillStyle = '#f6f1e6'
  ctx.fillRect(0, 0, 256, 320)
  ctx.fillStyle = '#e7dfd0'
  ctx.beginPath()
  ctx.moveTo(78, 78)
  ctx.lineTo(48, 118)
  ctx.lineTo(70, 136)
  ctx.lineTo(92, 108)
  ctx.lineTo(92, 250)
  ctx.lineTo(164, 250)
  ctx.lineTo(164, 108)
  ctx.lineTo(186, 136)
  ctx.lineTo(208, 118)
  ctx.lineTo(178, 78)
  ctx.quadraticCurveTo(128, 108, 78, 78)
  ctx.fill()
  ctx.fillStyle = '#f7f3ea'
  ctx.fillRect(108, 86, 40, 18)
  ctx.fillStyle = lifeTuning.colors.jerseyNumber
  ctx.font = '700 92px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('22', 128, 176)
  return publish(el, anisotropy)
}

export function createCalendarTexture(anisotropy: number) {
  const { el, ctx } = canvas(512, 680)
  ctx.fillStyle = '#f4efe4'
  ctx.fillRect(0, 0, 512, 680)
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(90,70,50,0.035)' : 'rgba(255,255,255,0.04)'
    ctx.fillRect((i * 47) % 512, (i * 89) % 680, 40, 8)
  }
  ctx.fillStyle = '#2c3c58'
  ctx.font = '600 42px Georgia, serif'
  ctx.textAlign = 'left'
  ctx.fillText('训练打卡', 36, 64)
  ctx.font = '500 18px sans-serif'
  ctx.fillStyle = '#6d6458'
  ctx.fillText('这个月 · 随手勾', 38, 96)
  const days = ['一', '二', '三', '四', '五', '六', '日']
  days.forEach((label, i) => {
    ctx.fillStyle = '#8a8174'
    ctx.font = '600 16px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(label, 68 + i * 58, 142)
  })
  const checked = new Set([2, 3, 5, 8, 9, 12, 15, 16, 19, 22])
  for (let n = 1; n <= 30; n++) {
    const col = (n - 1) % 7
    const row = Math.floor((n - 1) / 7)
    const x = 68 + col * 58
    const y = 188 + row * 78
    ctx.fillStyle = '#fffdf8'
    ctx.fillRect(x - 22, y - 22, 44, 44)
    ctx.strokeStyle = 'rgba(44,60,88,0.18)'
    ctx.strokeRect(x - 22, y - 22, 44, 44)
    if (checked.has(n)) {
      ctx.strokeStyle = '#5f7a68'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x - 10, y)
      ctx.lineTo(x - 2, y + 9)
      ctx.lineTo(x + 12, y - 10)
      ctx.stroke()
    } else {
      ctx.fillStyle = '#2c3c58'
      ctx.font = '500 16px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(n), x, y + 6)
    }
  }
  return publish(el, anisotropy)
}

export function createPosterTexture(kind: 'blocks' | 'arcs' | 'dots', anisotropy: number) {
  const { el, ctx } = canvas(256, 320)
  ctx.fillStyle = kind === 'arcs' ? '#e7e2d6' : '#f3eee4'
  ctx.fillRect(0, 0, 256, 320)
  if (kind === 'blocks') {
    ctx.fillStyle = '#31425f'
    ctx.fillRect(28, 36, 90, 120)
    ctx.fillStyle = '#8d735c'
    ctx.fillRect(132, 70, 96, 64)
    ctx.fillStyle = '#5e6b58'
    ctx.fillRect(36, 180, 70, 100)
    ctx.fillStyle = '#d5c3a4'
    ctx.fillRect(124, 168, 100, 112)
  } else if (kind === 'arcs') {
    ctx.strokeStyle = '#31425f'
    ctx.lineWidth = 10
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.arc(40, 160, 40 + i * 28, -0.6, 0.8)
      ctx.stroke()
    }
    ctx.fillStyle = '#8d735c'
    ctx.fillRect(150, 48, 70, 220)
  } else {
    const colors = ['#31425f', '#8d735c', '#5e6b58', '#6e5a62', '#c4b49a']
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = colors[i % colors.length]
      ctx.beginPath()
      ctx.arc(40 + (i % 4) * 56, 48 + Math.floor(i / 4) * 64, 10 + (i % 3) * 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return publish(el, anisotropy)
}

export function createRugTexture(anisotropy: number) {
  const { el, ctx } = canvas(512, 512)
  const { rugA, rugB } = lifeTuning.colors
  ctx.clearRect(0, 0, 512, 512)
  const grad = ctx.createRadialGradient(240, 230, 40, 256, 256, 240)
  grad.addColorStop(0, rugA)
  grad.addColorStop(0.72, rugB)
  grad.addColorStop(1, 'rgba(183, 192, 198, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(256, 256, 230, 210, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(90, 74, 58, 0.35)'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.ellipse(256, 256, 196, 176, 0, 0, Math.PI * 2)
  ctx.stroke()
  return publish(el, anisotropy)
}

export function createDoormatTexture(anisotropy: number) {
  const { el, ctx } = canvas(256, 128)
  ctx.fillStyle = lifeTuning.colors.mat
  ctx.fillRect(0, 0, 256, 128)
  ctx.fillStyle = 'rgba(255,248,236,0.18)'
  for (let x = 0; x < 256; x += 14) ctx.fillRect(x, 0, 6, 128)
  ctx.strokeStyle = 'rgba(50, 38, 28, 0.35)'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 240, 112)
  return publish(el, anisotropy)
}

export function createYogaTexture(anisotropy: number) {
  const { el, ctx } = canvas(128, 256)
  ctx.fillStyle = '#f2efe8'
  ctx.fillRect(0, 0, 128, 256)
  ctx.fillStyle = lifeTuning.colors.yoga
  for (let y = 0; y < 256; y += 18) ctx.fillRect(0, y, 128, 8)
  return publish(el, anisotropy, true)
}

export function createGapTexture(anisotropy: number) {
  const { el, ctx } = canvas(128, 64)
  const grad = ctx.createRadialGradient(64, 32, 4, 64, 32, 60)
  grad.addColorStop(0, 'rgba(255, 196, 120, 0.95)')
  grad.addColorStop(1, 'rgba(255, 196, 120, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 64)
  return publish(el, anisotropy)
}

export function createTargetTexture(anisotropy: number) {
  const { el, ctx } = canvas(128, 128)
  ctx.fillStyle = '#f7f3ea'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = '#2c3544'
  ctx.lineWidth = 6
  ctx.strokeRect(28, 22, 72, 84)
  ctx.strokeRect(46, 40, 36, 48)
  return publish(el, anisotropy)
}

/** Real basketball layout: equator, one meridian and two curved side seams, on a 2:1 equirect map. */
export function createBallTexture(anisotropy: number) {
  const { el, ctx } = canvas(512, 256)
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.5, '#f4f4f4')
  grad.addColorStop(1, '#ffffff')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#1f1714'
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 128)
  ctx.lineTo(512, 128)
  for (const x of [0, 256, 512]) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 256)
  }
  for (const cx of [128, 384]) {
    ctx.moveTo(cx - 70, 0)
    ctx.bezierCurveTo(cx - 10, 70, cx - 10, 186, cx - 70, 256)
    ctx.moveTo(cx + 70, 0)
    ctx.bezierCurveTo(cx + 10, 70, cx + 10, 186, cx + 70, 256)
  }
  ctx.stroke()
  return publish(el, anisotropy, true)
}

/** Fine pebble grain used as a bump map on balls and rubber. */
export function createPebbleTexture(anisotropy: number) {
  const { el, ctx } = canvas(256, 128)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 128)
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 2600; i++) {
    const v = 150 + Math.floor(rand() * 90)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.beginPath()
    ctx.arc(rand() * 256, rand() * 128, 0.8 + rand() * 1.1, 0, Math.PI * 2)
    ctx.fill()
  }
  return publish(el, anisotropy, true)
}

/** White acrylic backboard: orange border and shooter's square. */
export function createBackboardTexture(anisotropy: number) {
  const { el, ctx } = canvas(384, 256)
  const grad = ctx.createLinearGradient(0, 0, 384, 256)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(1, '#eef1f3')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 384, 256)
  ctx.strokeStyle = '#e2552a'
  ctx.lineWidth = 12
  ctx.strokeRect(14, 14, 356, 228)
  ctx.lineWidth = 9
  ctx.strokeRect(136, 120, 112, 92)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.beginPath()
  ctx.moveTo(30, 30)
  ctx.lineTo(120, 30)
  ctx.lineTo(60, 110)
  ctx.lineTo(30, 110)
  ctx.fill()
  return publish(el, anisotropy)
}

/** Charcoal grip tape with a cut-out wordmark stripe. */
export function createGripTexture(anisotropy: number) {
  const { el, ctx } = canvas(128, 512)
  ctx.fillStyle = '#26282d'
  ctx.fillRect(0, 0, 128, 512)
  let seed = 11
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.25)'
    ctx.fillRect(rand() * 128, rand() * 512, 1.5, 1.5)
  }
  ctx.fillStyle = '#e8dcc4'
  ctx.fillRect(0, 236, 128, 10)
  ctx.fillStyle = '#e2552a'
  ctx.fillRect(0, 252, 128, 10)
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  for (const y of [120, 392]) for (const x of [44, 84]) {
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  return publish(el, anisotropy)
}

/** Tall deck graphic. V runs along the board length. */
export function createDeckArtTexture(variant: number, anisotropy: number) {
  const { el, ctx } = canvas(128, 512)
  const palettes = [
    { base: '#efe4cf', a: '#2f4a6b', b: '#e2552a', c: '#e9b949' },
    { base: '#22313f', a: '#f1e6d2', b: '#6fa38b', c: '#e2552a' },
    { base: '#d9644a', a: '#f5ecdc', b: '#27354a', c: '#f2c35b' },
    { base: '#3c5a4c', a: '#f3e8d3', b: '#e9b949', c: '#d9644a' },
  ]
  const p = palettes[variant % palettes.length]
  ctx.fillStyle = p.base
  ctx.fillRect(0, 0, 128, 512)
  if (variant % 4 === 0) {
    ctx.fillStyle = p.a
    ctx.beginPath()
    ctx.arc(64, 200, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = p.b
    for (let i = 0; i < 5; i++) ctx.fillRect(0, 290 + i * 26, 128, 12)
    ctx.fillStyle = p.c
    ctx.fillRect(0, 80, 128, 14)
  } else if (variant % 4 === 1) {
    ctx.strokeStyle = p.a
    ctx.lineWidth = 9
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      ctx.arc(64, 256, 18 + i * 22, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = p.c
    ctx.beginPath()
    ctx.arc(64, 256, 12, 0, Math.PI * 2)
    ctx.fill()
  } else if (variant % 4 === 2) {
    ctx.fillStyle = p.b
    ctx.beginPath()
    ctx.moveTo(0, 360)
    ctx.lineTo(64, 230)
    ctx.lineTo(128, 360)
    ctx.fill()
    ctx.fillStyle = p.a
    ctx.beginPath()
    ctx.moveTo(30, 360)
    ctx.lineTo(64, 290)
    ctx.lineTo(98, 360)
    ctx.fill()
    ctx.fillStyle = p.c
    ctx.beginPath()
    ctx.arc(64, 150, 30, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.fillStyle = p.a
    for (let i = 0; i < 8; i++) ctx.fillRect(14 + (i % 2) * 50, 60 + i * 50, 50, 26)
    ctx.fillStyle = p.b
    ctx.fillRect(0, 240, 128, 32)
  }
  // Maple ply peeking at the tips.
  ctx.fillStyle = 'rgba(0,0,0,0.12)'
  ctx.fillRect(0, 0, 128, 6)
  ctx.fillRect(0, 506, 128, 6)
  return publish(el, anisotropy)
}
