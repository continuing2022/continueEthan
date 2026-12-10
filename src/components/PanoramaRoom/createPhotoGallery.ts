import { Group, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import { roomArtwork } from '../../pages/roomExhibits'
import { roomModel, type Track } from './roomModel'
import { experienceWallLayout, roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'
import { textileTexture } from './textilePatterns'

const BASE = import.meta.env.BASE_URL

const PRINTS = [
  { src: `${BASE}scene/gallery/anime-family.jpg`, x: -1.44, y: 0.02, w: 0.76, h: 0.53, tilt: 0.06 },
  { src: `${BASE}scene/gallery/anime-cats.jpg`, x: -0.48, y: 0.11, w: 0.62, h: 0.42, tilt: -0.05 },
  { src: roomArtwork.experienceFrame, x: 0.43, y: 0.00, w: 0.78, h: 0.55, tilt: 0.038 },
  { src: `${BASE}scene/gallery/anime-night.jpg`, x: 1.45, y: -0.04, w: 0.82, h: 0.51, tilt: -0.039 },
]

export function createPhotoGallery(track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  const root = new Group()
  root.rotation.y = Math.PI / 2
  const { group, box, mesh } = roomModel(track, finish)
  const frameMat = finish(roomPalette.ink)
  const matMat = finish('#FFFAF0', { style: 'flat' })
  matMat.userData.galleryPrint = true
  const frameShadow = finish(roomPalette.ink, { style: 'flat' })
  const loader = new TextureLoader()
  let disposed = false
  track({ dispose: () => { disposed = true } })
  const placeholder = track(textileTexture(384, 256, anisotropy, ctx => {
    ctx.fillStyle = '#F4E3B8'
    ctx.fillRect(0, 0, 384, 256)
    ctx.strokeStyle = '#9A6A44'
    ctx.lineWidth = 4
    ctx.setLineDash([8, 6])
    ctx.strokeRect(16, 16, 352, 224)
    ctx.fillStyle = roomPalette.ink
    ctx.font = '32px "Noto Sans SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('插画位', 192, 128)
  }))

  for (const { src, x, y, w, h, tilt } of PRINTS) {
    const frame = group(root, [x, y, 0])
    frame.rotation.z = tilt
    const backing = box(frame, [w + 0.1, h + 0.1, 0.042], [0, 0, 0.021], frameMat, 0.011)
    backing.castShadow = false
    const wallShadow = mesh(
      frame,
      track(new PlaneGeometry(w + 0.1, h + 0.1)), frameShadow,
      [0.025, -0.025, 0.003],
    )
    wallShadow.userData.noOutline = true
    mesh(frame, track(new PlaneGeometry(w + 0.055, h + 0.055)), matMat, [0, 0, 0.043])
    const artMat = finish('#FFFFFF', { map: placeholder, style: 'flat' })
    artMat.userData.galleryPrint = true
    mesh(frame, track(new PlaneGeometry(w, h)), artMat, [0, 0, 0.045])
    if (src) {
      const texture = track(loader.load(src, loaded => {
        if (disposed) return
        artMat.map = loaded
        wake()
      }))
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = anisotropy
    }
  }
  function setCompact(compact: boolean) {
    root.position.set(-3.79, 2.72, compact ? experienceWallLayout.compactZ : experienceWallLayout.center[2])
  }
  setCompact(false)
  return { root, setCompact }
}
