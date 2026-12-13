import { DoubleSide, Group, MathUtils, Mesh, PlaneGeometry, Vector2 } from 'three'
import { roomModel, type Track, type WindowRect } from './roomModel'
import type { RoomFinish } from './roomToon'
import { textileTexture } from './textilePatterns'

export type CurtainSide = 'left' | 'right'

export function createWindowCurtains(track: Track, finish: RoomFinish, win: WindowRect, anisotropy: number) {
  const root = new Group()
  root.name = 'window-curtains'
  const { box, rod, oval } = roomModel(track, finish)
  const x = win.x - 0.25
  const railY = win.yMax + 0.21
  const left = win.zMin - 0.19
  const right = win.zMax + 0.19
  const maxWidth = (right - left) / 2 + 0.018
  const minWidth = 0.25
  const travel = maxWidth - minWidth
  const drop = railY - win.yMin + 0.17
  const startingOpening = 0.56
  const lightOpening = new Vector2()
  const folds = 6
  const ridgeWidth = 0.04

  const rail = finish('#AA7149')
  const brackets = finish('#98654D')
  rod(root, [x, railY, left - 0.12], [x, railY, right + 0.12], 0.025, rail)
  for (const edge of [left, right]) {
    const z = edge === left ? edge - 0.09 : edge + 0.09
    box(root, [0.27, 0.057, 0.07], [win.x - 0.125, railY - 0.012, z], brackets)
    oval(root, [0.037, 0.037, 0.044], [x, railY, z], rail)
  }

  const map = track(textileTexture(576, 1152, anisotropy, ctx => {
    const { width, height } = ctx.canvas
    const repeat = width / folds
    // The centre half of the UV strip covers the outward face of each fold.
    const radius = 8.5
    const radiusX = radius * (drop / height) * (repeat / 2) / ridgeWidth
    // The bright ridges and the dotted print move with the same cloth UVs.
    for (let col = 0; col < folds; col++) {
      const start = col * repeat
      const shading = ctx.createLinearGradient(start, 0, start + repeat, 0)
      shading.addColorStop(0, '#EDB65D')
      shading.addColorStop(0.24, '#FFE096')
      shading.addColorStop(0.48, '#FFEEAE')
      shading.addColorStop(0.76, '#FFDA86')
      shading.addColorStop(1, '#EDB65D')
      ctx.fillStyle = shading
      ctx.fillRect(start, 0, repeat, height)
      ctx.fillStyle = '#EA8745CF'
      for (let y = 86; y < height - 52; y += 119) {
        ctx.beginPath()
        ctx.ellipse(start + repeat / 2, y, radiusX, radius, 0, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    ctx.fillStyle = '#A9612938'
    ctx.fillRect(0, 39, width, 3)
    ctx.fillRect(0, height - 46, width, 4)
    ctx.fillRect(0, height - 22, width, 2)
  }))
  const material = finish('#FFFFFF', {
    map, side: DoubleSide, style: 'flat', transparent: true, opacity: 0.98, depthWrite: false,
  })

  function panel(side: CurtainSide) {
    const geometry = track(new PlaneGeometry(1, 1, folds * 4, 12))
    const cloth = new Mesh(geometry, material)
    cloth.rotation.y = -Math.PI / 2
    cloth.renderOrder = 4
    cloth.userData.curtainSide = side
    cloth.userData.hitTest = () => true
    cloth.userData.noOutline = true
    root.add(cloth)
    const uv = geometry.attributes.uv
    const points = geometry.attributes.position
    const direction = side === 'left' ? -1 : 1
    const outer = side === 'left' ? left : right
    let opening = startingOpening
    let foldDepth = 0

    // Each fold runs from a valley over two shoulders and a crest to the next valley.
    const profile = [-1, 0.9, 1, 0.9]
    const shape = Array.from({ length: points.count }, (_, i) => {
      const u = uv.getX(i)
      const fall = 1 - uv.getY(i)
      const phase = u * 7 + direction
      const section = Math.round(u * folds * 4) % 4
      const shoulder = section === 1 ? -1 : section === 3 ? 1 : 0
      points.setY(i, -fall * drop + Math.cos(u * folds * 2 * Math.PI) * 0.009 * fall ** 5)
      return { pleat: profile[section], shoulder, a: Math.cos(phase) * fall ** 2, b: Math.sin(phase) * fall ** 2 }
    })

    function fold(elapsed: number, wind = 0) {
      const sin = Math.sin(elapsed * 1.65) * wind * 0.048
      const cos = Math.cos(elapsed * 1.65) * wind * 0.048
      for (let i = 0; i < points.count; i++) {
        const { pleat, a, b } = shape[i]
        points.setZ(i, pleat * foldDepth + sin * a + cos * b)
      }
      points.needsUpdate = true
    }

    return {
      fold,
      getOpening: () => opening,
      setOpening(value: number) {
        opening = MathUtils.clamp(value, 0, 1)
        const width = maxWidth - opening * travel
        // Gather the fabric between dots first, keeping the print close to its natural size.
        const foldWidth = width / folds
        const faceWidth = Math.min(ridgeWidth, foldWidth * 0.68)
        const shift = (faceWidth - foldWidth / 2) / (2 * width)
        for (let i = 0; i < points.count; i++) {
          points.setX(i, uv.getX(i) - 0.5 + shape[i].shoulder * shift)
        }
        foldDepth = Math.min(0.03, (foldWidth - faceWidth) * 0.22)
        const innerEdge = outer - direction * width
        if (side === 'left') lightOpening.x = innerEdge
        else lightOpening.y = innerEdge
        const depthOffset = side === 'left' ? 0.018 : 0
        cloth.position.set(x + depthOffset, railY - 0.023, outer - direction * width / 2)
        cloth.scale.x = width
        cloth.updateWorldMatrix(true, false)
        fold(0)
      },
    }
  }

  const panels = { left: panel('left'), right: panel('right') }
  panels.left.setOpening(startingOpening)
  panels.right.setOpening(startingOpening)

  return {
    root,
    material,
    planeX: x,
    travel,
    lightOpening,
    getOpening: (side: CurtainSide) => panels[side].getOpening(),
    setOpening(side: CurtainSide, value: number) {
      panels[side].setOpening(value)
    },
    toggle() {
      const opening = Math.min(panels.left.getOpening(), panels.right.getOpening()) < 0.5 ? 1 : 0
      panels.left.setOpening(opening)
      panels.right.setOpening(opening)
      return opening > 0.5
    },
    tick(elapsed: number, wind: number) {
      panels.left.fold(elapsed, wind)
      panels.right.fold(elapsed, wind)
    },
  }
}
