import { Group, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import { roomModel, type Track } from './roomModel'
import { roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

const WALL_Z = -3.8
const BASE = import.meta.env.BASE_URL

// Stagger the prints above the project cards, with the smaller print hung higher.
const PRINTS = [
  { file: 'anime-family.jpg', x: -1.22, y: 2.36, w: 0.77, h: 0.54, tilt: 0.045 },
  { file: 'anime-cats.jpg', x: -0.18, y: 2.50, w: 0.59, h: 0.40, tilt: -0.055 },
  { file: 'anime-night.jpg', x: 1.18, y: 2.32, w: 0.81, h: 0.50, tilt: -0.032 },
]

export function createSofaGallery(track: Track, finish: RoomFinish, anisotropy = 8) {
  const root = new Group()
  const { group, box, mesh } = roomModel(track, finish)
  const frameMat = finish(roomPalette.ink)
  const matMat = finish('#FFFDF7', { style: 'flat' })
  matMat.userData.galleryPrint = true
  const loader = new TextureLoader()

  for (const { file, x, y, w, h, tilt } of PRINTS) {
    const texture = track(loader.load(`${BASE}scene/gallery/${file}`))
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = anisotropy
    const frame = group(root, [x, y, WALL_Z])
    frame.rotation.z = tilt
    const backing = box(frame, [w + 0.1, h + 0.1, 0.03], [0, 0, 0.016], frameMat, 0.006)
    backing.castShadow = false
    const wallShadow = mesh(
      frame,
      track(new PlaneGeometry(w + 0.16, h + 0.16)),
      finish('#3D3145', { style: 'flat', transparent: true, opacity: 0.16, depthWrite: false }),
      [0.014, -0.022, 0.003],
    )
    wallShadow.userData.noOutline = true
    mesh(frame, track(new PlaneGeometry(w + 0.07, h + 0.07)), matMat, [0, 0, 0.032])
    const artMat = finish('#FFFFFF', { map: texture, style: 'flat' })
    artMat.userData.galleryPrint = true
    mesh(frame, track(new PlaneGeometry(w, h)), artMat, [0, 0, 0.034])
  }
  return root
}
