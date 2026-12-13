import { Group, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import { roomArtwork } from '../../pages/roomExhibits'
import { roomModel, type Track } from './roomModel'
import { experienceWallLayout } from './roomPalette'
import type { RoomFinish } from './roomToon'

const gallery = `${import.meta.env.BASE_URL}scene/gallery/`
const prints = [
  `${gallery}anime-family.jpg`,
  `${gallery}anime-cats.jpg`,
  ...(roomArtwork.experienceFrame ? [roomArtwork.experienceFrame] : []),
  `${gallery}anime-night.jpg`,
]

export function createPhotoGallery(track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  const root = new Group()
  root.rotation.y = Math.PI / 2
  root.userData.staticFurniture = true
  const { group, box, mesh, oval, cylinder, rod } = roomModel(track, finish, true)
  const wood = finish('#DE9756')
  const edge = finish('#9A552F')
  const cream = finish('#FFEDC7')
  const gold = finish('#FFBF43')
  const loader = new TextureLoader()
  let disposed = false
  track({ dispose: () => { disposed = true } })

  // The top of the ledge is the local origin for every keepsake.
  box(root, [4.06, 0.09, 0.29], [0, -0.045, 0.145], wood, 0.023)
  box(root, [4.01, 0.025, 0.265], [0, -0.092, 0.133], edge)
  box(root, [3.99, 0.012, 0.012], [0, -0.024, 0.29], cream, 0.004)
  for (const x of [-1.8, 1.8]) {
    box(root, [0.1, 0.155, 0.08], [x, -0.149, 0.046], wood, 0.019)
    oval(root, [0.018, 0.018, 0.01], [x, -0.182, 0.086], gold)
  }

  const spacing = prints.length === 3 ? 0.94 : 0.71
  const mat = finish('#FFFAF0', { style: 'flat' })
  mat.userData.galleryPrint = true
  prints.forEach((src, index) => {
    const width = spacing - (index === 1 ? 0.25 : 0.14)
    const height = width * 0.68
    const frame = group(root, [(index - (prints.length - 1) / 2) * spacing, 0, 0.184])
    // Lean back on the rear edge, keeping both bottom corners on the shelf.
    frame.rotation.x = -0.17
    box(frame, [width + 0.105, height + 0.116, 0.05], [0, height / 2 + 0.058, 0.025], edge, 0.016)
    mesh(frame, track(new PlaneGeometry(width + 0.065, height + 0.076)), mat, [0, height / 2 + 0.058, 0.052])
    const art = finish('#FFFFFF', { style: 'flat' })
    art.userData.galleryPrint = true
    const print = mesh(frame, track(new PlaneGeometry(width, height)), art, [0, height / 2 + 0.065, 0.054])
    print.visible = false
    const texture = track(loader.load(src, loaded => {
      if (disposed) return
      const ratio = loaded.image.width / loaded.image.height / (width / height)
      loaded.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio))
      loaded.offset.set((1 - loaded.repeat.x) / 2, (1 - loaded.repeat.y) / 2)
      art.map = loaded
      art.needsUpdate = true
      print.visible = true
      wake()
    }))
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = anisotropy
  })

  const books = group(root, [-1.89, 0, 0.14])
  const covers = [finish('#479D88'), gold, finish('#E9634B')]
  for (const [i, h] of [0.43, 0.52, 0.38].entries()) {
    const book = group(books, [i * 0.126, 0, 0])
    if (i === 2) book.rotation.z = -0.26
    box(book, [0.114, h, 0.23], [0, h / 2, 0], covers[i], 0.016)
    box(book, [0.087, 0.052, 0.009], [0, h - 0.09, 0.116], cream, 0.004)
    box(book, [0.103, 0.012, 0.009], [0, 0.055, 0.116], cream, 0.004)
  }

  const planter = group(root, [1.703, 0, 0.146])
  cylinder(planter, 0.151, 0.102, 0.205, [0, 0.103, 0], finish('#E97F53'))
  cylinder(planter, 0.161, 0.155, 0.053, [0, 0.199, 0], cream)
  cylinder(planter, 0.14, 0.14, 0.012, [0, 0.227, 0], edge)
  const leaves = [finish('#3D8B59'), finish('#76B458'), finish('#A1C958')]
  for (const [i, angle] of [-1.12, 0.83, -0.45, 0.26, 1.4, -1.54].entries()) {
    const stem = group(planter, [0, 0.23, (i - 2) * 0.029])
    stem.rotation.z = angle
    const length = 0.18 - Math.abs(angle) * 0.046
    rod(stem, [0, 0, 0], [0, length, 0], 0.009, leaves[0])
    oval(stem, [0.074, length, 0.04], [0, length * 1.36, 0], leaves[i % 3])
  }

  function setCompact(compact: boolean) {
    root.position.set(-3.795, 2.49, compact ? experienceWallLayout.compactZ : experienceWallLayout.center[2])
  }
  setCompact(false)
  return { root, setCompact }
}
