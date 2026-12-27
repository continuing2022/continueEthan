import { CanvasTexture, SRGBColorSpace } from 'three'

export function textileTexture(
  width: number,
  height: number,
  anisotropy: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  // These canvases are texture sources, never displayed. Prefer a CPU backing
  // store so painting fabric doesn't queue behind WebGL shader compilation.
  paint(canvas.getContext('2d', { willReadFrequently: true })!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  return texture
}

export function fibres(kind: 'cotton' | 'fleece' | 'minky') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const pixels = ctx.createImageData(128, 128)
  let seed = 962
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const weft = Math.sin(x * Math.PI / 2) * Math.cos(y * Math.PI / 4)
      const warp = Math.sin(y * Math.PI / 2) * Math.cos(x * Math.PI / 4)
      const value = kind === 'cotton' ? 128 + (weft + warp) * 55 + (random() - 0.5) * 48 : random() * 255
      const k = (y * 128 + x) * 4
      pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = value
      pixels.data[k + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

const colors = ['#DF4A3E', '#4F9668', '#3E95C2', '#F09A36', '#F8E9BE']

export function paintConfetti(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  index: number,
  beddingMotif = false,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((index % 7 - 3) * 0.38)
  const fill = colors[index % colors.length]
  ctx.fillStyle = fill
  ctx.beginPath()
  switch (index % 4) {
    case 0:
      ctx.roundRect(-size * 0.46, -size * 0.44, size * 0.92, size * 0.88, size * 0.18)
      break
    case 1:
      ctx.moveTo(0, -size * 0.56)
      ctx.lineTo(size * 0.54, size * 0.42)
      ctx.lineTo(-size * 0.54, size * 0.42)
      ctx.closePath()
      break
    case 2:
      ctx.roundRect(-size * 0.5, -size * 0.38, size, size * 0.76, size * 0.14)
      break
    case 3:
      for (let tip = 0; tip < 10; tip++) {
        const angle = -Math.PI / 2 + tip * Math.PI / 5
        const radius = size * (tip % 2 ? 0.27 : 0.56)
        if (tip === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
        else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
      }
      ctx.closePath()
      break
  }
  ctx.fill()

  if (beddingMotif && fill !== '#F8E9BE') {
    ctx.fillStyle = '#FFF7E4'
    ctx.beginPath()
    if (index % 3 === 0) {
      for (let p = 0; p < 4; p++) {
        const a = (p * Math.PI) / 2
        ctx.ellipse(Math.cos(a) * size * 0.11, Math.sin(a) * size * 0.11, size * 0.08, size * 0.08, 0, 0, Math.PI * 2)
      }
    } else {
      ctx.ellipse(0, index % 4 === 1 ? size * 0.1 : 0, size * 0.13, size * 0.12, 0, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  ctx.restore()
}
