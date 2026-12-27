import {
  BufferAttribute, CanvasTexture, LinearMipmapLinearFilter, Mesh, NoColorSpace, RepeatWrapping,
  type BufferGeometry, type Object3D, type Texture,
} from 'three'
import type { Track, XYZ } from './roomModel'
import type { RoomFinish } from './roomToon'
import { fibres, textileTexture } from './textilePatterns'
import aoUrl from './beddingAO.png'
import faceUrl from './shiroStitches.png'

// Pixel rectangles in the baked 1024² atlas. Leave gutters for mip filtering.
const atlas = {
  sheet: [644, 792, 376, 228],
  duvet: [4, 4, 632, 476], cuff: [4, 488, 632, 104],
  left: [644, 296, 376, 240], right: [644, 544, 376, 240],
  plush: [4, 600, 316, 284], shiro: [328, 600, 308, 192],
  earL: [328, 804, 128, 72], earR: [464, 804, 128, 72],
} as const

type Panel = keyof typeof atlas
type Fibre = 'cotton' | 'minky'

export function bedFabrics(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  const sources = { cotton: fibres('cotton'), minky: fibres('minky') }
  const filter = <T extends Texture>(map: T) => {
    map.anisotropy = Math.max(1, anisotropy)
    map.generateMipmaps = true
    map.minFilter = LinearMipmapLinearFilter
    return map
  }

  // Start with neutral cloth while the two bundled PNGs decode, even on demand-rendered frames.
  function load(url: string, onLoad?: (image: HTMLImageElement) => void) {
    const texture: Texture = track(filter(textileTexture(1, 1, anisotropy, ctx => {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 1, 1)
    })))
    const image = new Image()
    image.onload = () => {
      // WebGL allocates immutable storage if the placeholder reached the first frame.
      texture.dispose()
      texture.image = image
      texture.needsUpdate = true
      onLoad?.(image)
      wake()
    }
    texture.addEventListener('dispose', () => { image.onload = null })
    image.src = url
    return texture
  }
  const aoMap = load(aoUrl)
  aoMap.colorSpace = NoColorSpace
  aoMap.channel = 1

  function panel(
    name: Panel, geometry: BufferGeometry, map: Texture | null, fibre: Fibre,
    width: number, height: number, position: XYZ = [0, 0, 0], host = parent,
  ) {
    const [x, y, w, h] = atlas[name]
    const uv = geometry.getAttribute('uv')
    const ao = new BufferAttribute(new Float32Array(uv.count * 2), 2)
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i)
      const v = uv.getY(i)
      // Mirror the clean side of the duvet AO, avoiding the baked throw shadow from u ≈ 0.45.
      const aoU = name === 'duvet' ? Math.min(u, 1 - u, 0.42) : u
      ao.setXY(i, (x + aoU * w) / 1024, 1 - (y + (1 - v) * h) / 1024)
    }
    geometry.setAttribute('uv1', ao)

    const bumpMap = track(filter(new CanvasTexture(sources[fibre])))
    bumpMap.wrapS = bumpMap.wrapT = RepeatWrapping
    bumpMap.repeat.set(width * 3.8, height * (fibre === 'cotton' ? 3.8 : 2.8))
    if (name === 'shiro') {
      map = load(faceUrl, image => {
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        // Invert the extracted embroidery, then break up the high spots with satin stitches.
        ctx.drawImage(image, 0, 0)
        ctx.globalCompositeOperation = 'difference'
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = '#999'
        for (let i = 0; i < canvas.width; i += 5) ctx.fillRect(i, 0, 2, canvas.height)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 0.64
        ctx.fillStyle = ctx.createPattern(sources.minky, 'repeat')!
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        bumpMap.dispose()
        bumpMap.image = canvas
        bumpMap.repeat.set(1, 1)
        bumpMap.needsUpdate = true
      })
    }
    const material = finish.fabric({
      color: name === 'sheet' ? '#FAF4E6' : '#FFFFFF',
      map: map && filter(map), aoMap, aoMapIntensity: 0.88, bumpMap,
      roughness: fibre === 'cotton' ? 0.89 : 0.95,
      bumpScale: fibre === 'cotton' ? 0.14 : 0.21,
    })
    const part = new Mesh(geometry, material)
    part.name = 'bedding-' + name
    part.position.set(...position)
    host.add(part)
    return part
  }
  return panel
}
