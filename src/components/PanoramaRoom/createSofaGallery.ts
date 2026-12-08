import { Group, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import { roomModel, type Track, type XYZ } from './roomModel'
import { roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

const WALL_Z = -3.8
const BASE = import.meta.env.BASE_URL

// Anime prints hung salon-style above the three project cards (CSS3D slots at y = 1.56).
const PRINTS: ReadonlyArray<{ file: string; at: XYZ; w: number; h: number }> = [
  { file: 'anime-family.jpg', at: [-0.74, 2.2, 0], w: 0.64, h: 0.45 },
  { file: 'anime-cats.jpg', at: [0.02, 2.26, 0], w: 0.5, h: 0.34 },
  { file: 'anime-night.jpg', at: [0.8, 2.19, 0], w: 0.68, h: 0.42 },
]

export function createSofaGallery(track: Track, finish: RoomFinish, anisotropy = 8) {
  const root = new Group()
  const { box, mesh } = roomModel(track, finish)
  const frameMat = finish(roomPalette.ink)
  const matMat = finish('#FFFDF7', { style: 'flat' })
  const loader = new TextureLoader()

  for (const { file, at, w, h } of PRINTS) {
    const texture = track(loader.load(`${BASE}scene/gallery/${file}`))
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = anisotropy
    const [x, y] = at
    box(root, [w + 0.1, h + 0.1, 0.03], [x, y, WALL_Z + 0.016], frameMat, 0.006).castShadow = true
    mesh(root, track(new PlaneGeometry(w + 0.07, h + 0.07)), matMat, [x, y, WALL_Z + 0.032])
    mesh(root, track(new PlaneGeometry(w, h)), finish('#FFFFFF', { map: texture, style: 'flat' }), [x, y, WALL_Z + 0.034])
  }
  return root
}
