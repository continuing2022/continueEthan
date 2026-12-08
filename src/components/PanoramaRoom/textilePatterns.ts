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
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  return texture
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
