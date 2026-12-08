import { DoubleSide, Group, MathUtils, Mesh, PlaneGeometry, Vector2 } from 'three'
import { roomModel, type Track, type WindowRect } from './roomModel'
import type { RoomFinish } from './roomToon'
import { paintConfetti, textileTexture } from './textilePatterns'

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

  const rail = finish('#AA7149')
  const brackets = finish('#98654D')
  rod(root, [x, railY, left - 0.12], [x, railY, right + 0.12], 0.025, rail)
  for (const edge of [left, right]) {
    const z = edge === left ? edge - 0.09 : edge + 0.09
    box(root, [0.27, 0.057, 0.07], [win.x - 0.125, railY - 0.012, z], brackets)
    oval(root, [0.037, 0.037, 0.044], [x, railY, z], rail)
  }

  const map = track(textileTexture(512, 768, anisotropy, ctx => {
    const shading = ctx.createLinearGradient(0, 0, 512, 0)
    for (let i = 0; i <= 32; i++) {
      const shade = Math.round(14 * (1 + Math.sin(i * Math.PI / 2)))
      shading.addColorStop(i / 32, `rgb(${255 - shade}, ${248 - shade}, ${232 - shade})`)
    }
    ctx.fillStyle = shading
    ctx.fillRect(0, 0, 512, 768)

    ctx.globalAlpha = 0.57
    for (let i = 0; i < 19; i++) {
      const col = i % 4
      paintConfetti(ctx, 65 + col * 124 + Math.sin(i * 2) * 33,
        74 + Math.floor(i / 4) * 152 + Math.cos(i * 3) * 35, 23 + (i % 4) * 3, i)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = '#BB9E792E'
    ctx.fillRect(0, 34, 512, 2)
    ctx.fillRect(0, 732, 512, 3)
    ctx.fillRect(0, 750, 512, 1)
  }))
  const material = finish('#FFFFFF', {
    map, side: DoubleSide, style: 'flat', transparent: true, opacity: 0.86, depthWrite: false,
  })

  function panel(side: CurtainSide) {
    const geometry = track(new PlaneGeometry(1, 1, 56, 12))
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

    function fold(elapsed: number) {
      for (let i = 0; i < points.count; i++) {
        const u = uv.getX(i)
        const fall = 1 - uv.getY(i)
        const pleat = Math.sin(u * Math.PI * 16)
        const breeze = Math.sin(elapsed * 1.15 + u * 7 + direction) * 0.016 * fall ** 2
        const hem = Math.cos(u * Math.PI * 16) * 0.012 * fall ** 5
        points.setXYZ(i, u - 0.5, -fall * drop + hem, pleat * (0.034 + 0.031 * opening) + breeze)
      }
      points.needsUpdate = true
    }

    return {
      fold,
      getOpening: () => opening,
      setOpening(value: number) {
        opening = MathUtils.clamp(value, 0, 1)
        const width = maxWidth - opening * travel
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
    tick(elapsed: number) {
      panels.left.fold(elapsed)
      panels.right.fold(elapsed)
    },
  }
}
