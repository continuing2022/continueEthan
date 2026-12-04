import type { Clip, EyeTrack, FrameLibrary } from './assets'

function anchors(track: EyeTrack, frame: number) {
  const rows = track.landmarks
  const right = rows.findIndex(row => row[0] >= frame)
  const b = rows[right < 0 ? rows.length - 1 : right]
  const a = rows[Math.max(0, right - 1)]
  const t = a === b ? 0 : (frame - a[0]) / (b[0] - a[0])
  const x = a[1] + (b[1] - a[1]) * t
  const y = a[2] + (b[2] - a[2]) * t
  const dx = a[3] + (b[3] - a[3]) * t - x
  const dy = a[4] + (b[4] - a[4]) * t - y
  return { x, y, angle: Math.atan2(dy, dx), span: Math.hypot(dx, dy) }
}

// A small, feathered pair of windows samples only the painted eyes. Its
// coordinate system runs between the eye landmarks so the windows follow the
// face. Neither the head silhouette nor the hand is displaced by a blink.
export function createEyeLayer() {
  const patch = document.createElement('canvas')
  patch.width = 94
  patch.height = 40
  const ctx = patch.getContext('2d')
  const mask = document.createElement('canvas')
  mask.width = patch.width
  mask.height = patch.height
  const brush = mask.getContext('2d')
  if (brush) {
    for (const x of [22, 72]) {
      brush.save()
      brush.translate(x, 20)
      brush.scale(19, 15)
      const feather = brush.createRadialGradient(0, 0, .64, 0, 0, 1)
      feather.addColorStop(0, '#fff')
      feather.addColorStop(1, 'transparent')
      brush.fillStyle = feather
      brush.fillRect(-1, -1, 2, 2)
      brush.restore()
    }
  }

  return (dest: CanvasRenderingContext2D, library: FrameLibrary, clip: Clip, track: EyeTrack,
    head: number, sample: number, alpha: number) => {
    if (!ctx || !brush || !alpha || head === sample) return
    const image = library.getFrame(clip, sample)
    if (!image) return
    const from = anchors(track, sample)
    const to = anchors(track, head)
    ctx.clearRect(0, 0, patch.width, patch.height)
    ctx.save()
    ctx.translate(22, 20)
    ctx.scale(50 / from.span, 50 / from.span)
    ctx.rotate(-from.angle)
    ctx.drawImage(image.image, image.x, image.y, image.width, image.height, -from.x, -from.y, image.width, image.height)
    ctx.restore()
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    dest.save()
    dest.translate(to.x, to.y)
    dest.rotate(to.angle)
    dest.scale(to.span / 50, to.span / 50)
    dest.globalAlpha = alpha
    dest.drawImage(patch, -22, -20)
    dest.restore()
  }
}
