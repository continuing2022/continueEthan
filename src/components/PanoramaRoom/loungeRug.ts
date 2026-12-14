import {
  BufferGeometry, CanvasTexture, ExtrudeGeometry, Float32BufferAttribute, LinearMipmapLinearFilter,
  Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry,
  type Object3D, type Texture,
} from 'three'
import type { Track } from './roomModel'
import type { RoomFinish } from './roomToon'
import { fibres, textileTexture } from './textilePatterns'
import aoUrl from './loungeAO.png'
import rugUrl from './lounge-rug-oatmeal.webp'

const width = 2.92
const depth = width / 1.5
const centerZ = -1.88
const radius = 0.095
export const tableShift = 0.12
export const rugHeight = 0.012

function outline(inset: number) {
  const x = width / 2 - radius, y = depth / 2 - radius, r = radius - inset
  const path = new Shape()
  path.moveTo(x + r, y)
  path.absarc(x, y, r, 0, Math.PI / 2, false)
  path.absarc(-x, y, r, Math.PI / 2, Math.PI, false)
  path.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI, false)
  path.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI, false)
  path.closePath()
  return path
}

export function loungeRug(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number, wake: () => void) {
  function load(baseColor: string, url: string) {
    const map: Texture = track(textileTexture(1, 1, anisotropy, ctx => {
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, 1, 1)
    }))
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      // Release the 1x1 placeholder before allocating the full mip chain.
      map.dispose()
      map.image = image
      map.needsUpdate = true
      wake()
    }
    image.src = url
    track({ dispose: () => { image.onload = null } })
    return map
  }

  const aoMap = load('#FFFFFF', aoUrl)
  aoMap.colorSpace = NoColorSpace
  aoMap.channel = 1
  const map = load('#EAD5B8', rugUrl)
  // Three clamps this value to the driver's EXT_texture_filter_anisotropic maximum.
  map.anisotropy = 16
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter

  const pile = track(new CanvasTexture(fibres('fleece')))
  pile.wrapS = pile.wrapT = RepeatWrapping
  pile.repeat.set(width * 4, depth * 3.2)
  pile.anisotropy = anisotropy
  const surface = track(new ShapeGeometry(outline(0.021), 12))
  const { position, uv } = surface.attributes
  const ao = uv.clone()
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / width + 0.5, v = position.getY(i) / depth + 0.5
    uv.setXY(i, u, v)
    ao.setXY(i, (4 + 594 * u) / 1024, 1 - (4 + 396 * (1 - v)) / 1024)
  }
  surface.setAttribute('uv1', ao)
  const rug = new Mesh(surface, finish.fabric({ map, aoMap, aoMapIntensity: 0.85, roughness: 0.94,
    bumpMap: pile, bumpScale: 0.17 }))
  // Remap the baked table contact patch only. The sofa and sleeping plush stay fixed.
  const mat = rug.material
  const lighting = mat.onBeforeCompile
  mat.onBeforeCompile = function (shader, renderer) {
    lighting.call(this, shader, renderer)
    shader.uniforms.tableShift = { value: tableShift }
    shader.fragmentShader = 'uniform float tableShift;\n' + shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `vec2 footprint = vec2((vAoMapUv.x * 1024.0 - 4.0) / 594.0, ((1.0 - vAoMapUv.y) * 1024.0 - 4.0) / 396.0);
       float underTable = (1.0 - smoothstep(0.17, 0.24, abs(footprint.x - 0.377)))
         * smoothstep(0.106, 0.19, footprint.y) * (1.0 - smoothstep(0.36, 0.54, footprint.y));
       vec2 rugContact = vAoMapUv + vec2(0.0, underTable * tableShift * 396.0 / (1024.0 * ${depth}));
       #define vAoMapUv rugContact
       #include <aomap_fragment>
       #undef vAoMapUv`,
    )
  }
  mat.customProgramCacheKey = () => 'rug-contact'
  rug.name = 'lounge-rug'
  rug.userData.loungeAO = true
  rug.userData.noOutline = true
  rug.position.set(0, rugHeight, centerZ)
  rug.rotation.x = -Math.PI / 2
  parent.add(rug)

  const base = new Mesh(track(new ExtrudeGeometry(outline(0.003), {
    depth: 0.004, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3, curveSegments: 12,
  })), finish('#C6A886'))
  base.position.set(0, 0.003, centerZ)
  base.rotation.x = -Math.PI / 2
  base.userData.noOutline = true
  parent.add(base)

  // Continuous perimeter UV for regularly spaced blanket stitches, including the bends.
  const outer = outline(0.002).getPoints(16), inner = outline(0.022).getPoints(16)
  const vertices: number[] = [], texcoords: number[] = [], indices: number[] = []
  let length = 0
  outer.forEach((p, i) => {
    if (i) length += p.distanceTo(outer[i - 1])
    vertices.push(p.x, p.y, 0, inner[i].x, inner[i].y, 0.002)
    texcoords.push(length / 0.017, 0, length / 0.017, 1)
    const k = 2 * i
    if (i) indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
  })
  const band = track(new BufferGeometry())
  band.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  band.setAttribute('uv', new Float32BufferAttribute(texcoords, 2))
  band.setIndex(indices)
  band.computeVertexNormals()
  const thread = track(textileTexture(32, 48, anisotropy, ctx => {
    ctx.fillStyle = '#DCC3A3'
    ctx.fillRect(0, 0, 32, 48)
    ctx.fillStyle = '#F1DFC6'
    ctx.fillRect(0, 8, 32, 4)
    ctx.fillRect(13, 8, 5, 31)
  }))
  thread.wrapS = RepeatWrapping
  const seam = new Mesh(band, finish.fabric({ map: thread, roughness: 0.94 }))
  seam.rotation.x = -Math.PI / 2
  seam.position.set(0, 0.0104, centerZ)
  seam.userData.noOutline = true
  parent.add(seam)

  const shadowMap = track(textileTexture(512, 352, anisotropy, ctx => {
    ctx.filter = 'blur(4px)'
    ctx.fillStyle = '#372119'
    ctx.beginPath()
    ctx.roundRect(13, 13, 486, 326, 16)
    ctx.fill()
  }))
  const shadow = new Mesh(track(new PlaneGeometry(width + 0.16, depth + 0.16)),
    track(new MeshBasicMaterial({ map: shadowMap, transparent: true, opacity: 0.42, depthWrite: false })))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.001, centerZ + 0.005)
  parent.add(shadow)
  return aoMap
}
