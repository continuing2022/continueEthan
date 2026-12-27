import {
  Group, LatheGeometry, MeshToonMaterial, Object3D, CatmullRomCurve3, TubeGeometry, CanvasTexture, RepeatWrapping, PlaneGeometry,
  PointLight, SphereGeometry, TorusGeometry, Vector2, Vector3, type Texture,
} from 'three'
import { loadQuilt, type BakedQuilt } from './quiltAsset'
import { fibres, textileTexture } from './textilePatterns'
import { createLandscape, createReadingRug, createShiroLamp, pleatedSilk } from './readingNook'
import { createSofa } from './createSofa'
import { loungeRug } from './loungeRug'
import { createLounge } from './createLounge'
import { createBedding } from './createBedding'
import { createLoungePlushies } from './createLoungePlushies'
import { roomModel, type Track, type XYZ } from './roomModel'
import { readingLamp, roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

type Finish = MeshToonMaterial

export function* createFurniture(track: Track, finish: RoomFinish, globeMap: Texture, maxAnisotropy: number, wake: () => void) {
  const root = new Group()
  const { group, mesh, box, rounded, rod, oval, cylinder } = roomModel(track, finish, true)
  const wood = finish(roomPalette.wood)
  const brass = finish(roomPalette.brass)
  const oat = finish('#F2DDB4')

  function ring(parent: Object3D, r: number, thickness: number, at: XYZ, material: Finish) {
    return mesh(parent, track(new TorusGeometry(r, thickness, 8, 48)), material, at)
  }

  function foot(parent: Object3D, lower: XYZ, upper: XYZ, baseR: number, topR: number, material: Finish) {
    const a = new Vector3(...lower)
    const b = new Vector3(...upper)
    const leg = cylinder(parent, topR, baseR, a.distanceTo(b), [0, 0, 0], material)
    leg.position.addVectors(a, b).multiplyScalar(0.5)
    leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
  }

  function makeChair() {
    const chair = group(root, [2.06, 0, -0.52], 1.18)
    chair.userData.staticFurniture = true
    const honey = finish('#BD8352')
    const weave = track(new CanvasTexture(fibres('cotton')))
    weave.wrapS = weave.wrapT = RepeatWrapping
    weave.repeat.set(2.2, 1.5)
    weave.anisotropy = maxAnisotropy
    const upholstery = finish.fabric({ color: '#4F996F', bumpMap: weave, bumpScale: 0.18, roughness: 0.92 })
    const trim = finish('#ACCA85')
    for (const x of [-0.209, 0.209]) {
      for (const z of [-0.18, 0.18]) {
        foot(chair, [x * 1.16, 0.012, z * 1.15], [x, 0.438, z], 0.022, 0.033, honey)
        cylinder(chair, 0.023, 0.021, 0.018, [x * 1.16, 0.009, z * 1.15], wood)
      }
      rod(chair, [x, 0.423, -0.198], [x, 0.829, -0.29], 0.025, honey)
      rod(chair, [x * 1.08, 0.202, -0.19], [x * 1.08, 0.202, 0.19], 0.016, wood)
      oval(chair, [0.018, 0.018, 0.008], [x, 0.748, -0.296], brass)
    }
    rod(chair, [-0.224, 0.199, 0.018], [0.224, 0.199, 0.018], 0.017, honey)
    box(chair, [0.543, 0.063, 0.504], [0, 0.441, 0], honey, 0.031)
    const seat = mesh(chair, rounded([0.535, 0.115, 0.49], 0.054), upholstery, [0, 0.51, 0.008])
    const backGeo = track(rounded([0.566, 0.313, 0.113], 0.054).clone())
    const verts = backGeo.getAttribute('position')
    const bend = (x: number) => 0.047 * (x / 0.283) ** 2
    for (let i = 0; i < verts.count; i++) verts.setZ(i, verts.getZ(i) + bend(verts.getX(i)))
    backGeo.computeVertexNormals()
    const back = mesh(chair, backGeo, upholstery, [0, 0.809, -0.216])
    back.rotation.x = -0.16
    // Follow the curved back rather than drawing a flat rectangular seam.
    for (const pad of [seat, back]) {
      const points: Vector3[] = []
      const radius = pad === seat ? 0.052 : 0.03
      const w = pad === seat ? 0.265 : 0.253
      const h = pad === seat ? 0.242 : 0.13
      for (let k = 0; k < 4; k++) {
        const cx = (k === 0 || k === 3 ? 1 : -1) * (w - radius)
        const cy = (k < 2 ? 1 : -1) * (h - radius)
        for (let i = 0; i <= 8; i++) {
          const a = (k + i / 8) * Math.PI / 2
          const x = cx + Math.cos(a) * radius
          const y = cy + Math.sin(a) * radius
          points.push(pad === seat ? new Vector3(x, 0.023, y) : new Vector3(x, y, bend(x) - 0.052))
        }
      }
      const piping = track(new TubeGeometry(new CatmullRomCurve3(points, true), 96, 0.0035, 5, true))
      mesh(pad, piping, trim, [0, 0, 0]).userData.noOutline = true
    }
    for (const x of [-0.104, 0, 0.104]) {
      oval(back, [0.015, 0.015, 0.006], [x, 0, bend(x) - 0.056], finish('#397252')).userData.noOutline = true
    }
    box(chair, [0.432, 0.059, 0.027], [0, 0.707, -0.283], honey, 0.013).rotation.x = -0.16
  }

  function makeFloorLamp() {
    const lamp = group(root, [...readingLamp])
    cylinder(lamp, 0.165, 0.179, 0.045, [0, 0.023, 0], wood)
    cylinder(lamp, 0.12, 0.138, 0.021, [0, 0.055, 0], brass)
    cylinder(lamp, 0.019, 0.028, 1.27, [0, 0.700, 0], wood)
    cylinder(lamp, 0.021, 0.023, 0.15, [0, 1.36, 0], brass)
    const shadeMat = finish('#FFF3D6', {
      map: pleatedSilk(track, maxAnisotropy),
      style: 'glint',
      emissive: '#FFBA66',
      emissiveIntensity: 0,
    })
    shadeMat.userData.lampEmissive = true
    const shadeProfile = [
      [0, -0.112], [0.214, -0.112], [0.240, -0.107], [0.256, -0.092],
      [0.258, -0.074], [0.243, -0.012], [0.215, 0.058], [0.185, 0.104],
      [0.160, 0.115], [0.140, 0.119], [0, 0.119],
    ].map(([radius, height]) => new Vector2(radius, height))
    const shade = track(new LatheGeometry(shadeProfile, 40))
    mesh(lamp, shade, shadeMat, [0, 1.49, 0])
    ring(lamp, 0.249, 0.008, [0, 1.389, 0], brass).rotation.x = Math.PI / 2
    ring(lamp, 0.168, 0.007, [0, 1.604, 0], oat).rotation.x = Math.PI / 2
    rod(lamp, [0.092, 1.43, 0], [0.092, 1.27, 0], 0.0035, brass)
    oval(lamp, [0.013, 0.022, 0.013], [0.092, 1.263, 0], wood)
    const light = track(new PointLight('#FFC27D', 0.45, 4.4, 1.85))
    light.position.set(0.08, 1.36, 0.14)
    lamp.add(light)
    return { lamp, light, shadeMat }
  }

  function makeCredenza() {
    const cabinet = group(root, [0, 0, 3.32], Math.PI)
    for (const x of [-1.01, 1.01]) for (const z of [-0.174, 0.174]) {
      foot(cabinet, [x * 1.065, 0, z * 1.24], [x, 0.244, z], 0.021, 0.038, wood)
    }
    box(cabinet, [2.15, 0.07, 0.372], [0, 0.222, 0], wood)
    box(cabinet, [2.47, 0.465, 0.478], [0, 0.487, -0.018], wood, 0.029)
    for (const y of [0.264, 0.721]) box(cabinet, [2.50, 0.034, 0.538], [0, y, 0], wood, 0.015)
    for (const x of [-1.224, 1.224]) box(cabinet, [0.045, 0.461, 0.528], [x, 0.491, 0], wood)
    for (const x of [-0.793, 0.012]) {
      box(cabinet, [0.787, 0.405, 0.025], [x, 0.491, 0.223], wood)
      box(cabinet, [0.023, 0.113, 0.022], [x + 0.301, 0.488, 0.255], brass)
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.347 + i * 0.141
      box(cabinet, [0.755, 0.126, 0.033], [0.812, y, 0.224], wood)
      box(cabinet, [0.112, 0.011, 0.019], [0.812, y + 0.006, 0.248], brass)
    }
    return group(cabinet, [-0.86, 0.738, 0.105])
  }

  function makeGlobe(support: Object3D) {
    const globe = group(support, [0, 0, 0])
    globe.scale.setScalar(0.64)
    cylinder(globe, 0.084, 0.111, 0.027, [0, 0.014, 0], wood)
    cylinder(globe, 0.028, 0.038, 0.039, [0, 0.046, 0], brass)
    const globeArc = mesh(globe, track(new TorusGeometry(0.164, 0.008, 8, 40, Math.PI)), brass, [0, 0.213, 0])
    globeArc.rotation.z = 1.21
    const tilt = group(globe, [0, 0.213, 0])
    tilt.rotation.z = -0.36
    rod(tilt, [0, -0.166, 0], [0, 0.166, 0], 0.006, brass)
    const globeSphereMat = finish('#E8E4CB', { map: globeMap })
    const globeSphere = mesh(tilt, track(new SphereGeometry(0.144, 32, 18)), globeSphereMat, [0,0,0])
    return { globe, globeSphere }
  }

  function* makeBed() {
    // Grow the bed toward the room while keeping the headboard and outer rail clear of the walls.
    const bed = group(root, [2.80, 0, 2.60], Math.PI)
    bed.scale.setScalar(1.18)
    bed.userData.staticFurniture = true
    const oak = finish('#C89058')
    const oakLight = finish('#D7A068')
    const oakDeep = finish('#A9723F')

    // Recessed low wooden plinth + rounded honey-oak platform rails (low cozy silhouette)
    box(bed, [1.40, 0.065, 1.66], [0, 0.033, 0.07], oakDeep, 0.012)
    for (const x of [-0.69, 0.69]) {
      for (const z of [-0.74, 0.88]) {
        box(bed, [0.09, 0.065, 0.09], [x, 0.033, z], oakDeep, 0.014)
      }
    }
    box(bed, [1.54, 0.135, 1.78], [0, 0.122, 0.07], oak, 0.026)
    box(bed, [1.48, 0.024, 1.72], [0, 0.188, 0.07], oakDeep, 0.01)

    // Thick box-shelf headboard flush against the south wall with an overhanging display ledge
    box(bed, [1.56, 0.77, 0.172], [0, 0.385, -0.896], oak, 0.022)
    box(bed, [1.44, 0.50, 0.024], [0, 0.44, -0.808], oakDeep, 0.012)
    for (const i of [-2, -1, 0, 1, 2]) {
      box(bed, [0.265, 0.46, 0.016], [i * 0.282, 0.44, -0.802], oak, 0.008)
    }
    box(bed, [1.58, 0.034, 0.192], [0, 0.784, -0.892], oakLight, 0.012)

    // Cute mini figurines & plush accents arranged along the headboard display ledge
    const dinoGreen = finish('#6FB07F')
    const toyRed = finish('#DF4E42')
    const toyBlue = finish('#4B88C8')
    const toyYellow = finish('#F4C246')
    const toyCream = finish('#FFF2DC')
    const eyes = finish('#402825')
    const blush = finish('#FD8879')
    const pair = [-1, 1]
    function smile(host: Object3D, y: number, z: number, w: number) {
      const arc = new CatmullRomCurve3([-1, 0, 1].map(t => new Vector3(t * w, y + t * t * w * 0.48, z)))
      mesh(host, track(new TubeGeometry(arc, 8, 0.0017, 5)), eyes, [0, 0, 0])
    }

    // Little green Waniyama-san / frog collectible on the far left of the ledge
    const frog = group(bed, [-0.67, 0.801, -0.845], 0.22)
    oval(frog, [0.028, 0.026, 0.026], [0, 0.024, 0], dinoGreen)
    oval(frog, [0.022, 0.016, 0.018], [0, 0.018, 0.012], toyCream)
    for (const s of [-1, 1]) oval(frog, [0.009, 0.01, 0.009], [s * 0.014, 0.046, 0.006], dinoGreen)

    frog.scale.setScalar(1.85)
    for (const side of pair) {
      oval(frog, [0.005, 0.006, 0.004], [side * 0.014, 0.047, 0.014], eyes)
      oval(frog, [0.005, 0.003, 0.002], [side * 0.017, 0.029, 0.021], blush)
      oval(frog, [0.011, 0.007, 0.014], [side * 0.018, 0.006, 0.01], dinoGreen)
    }
    smile(frog, 0.023, 0.031, 0.008)

    // Tiny Action-Kamen hero figurine beside the leaning comic cards
    const hero = group(bed, [-0.14, 0.801, -0.838], -0.15)
    cylinder(hero, 0.016, 0.018, 0.036, [0, 0.018, 0], toyBlue)
    oval(hero, [0.019, 0.018, 0.018], [0, 0.048, 0], toyCream)
    oval(hero, [0.02, 0.012, 0.019], [0, 0.056, -0.002], toyBlue)
    oval(hero, [0.006, 0.008, 0.005], [0.008, 0.063, 0.012], toyRed)

    hero.scale.setScalar(1.83)
    for (const side of pair) {
      oval(hero, [0.005, 0.004, 0.003], [side * 0.008, 0.047, 0.016], eyes)
      oval(hero, [0.01, 0.007, 0.014], [side * 0.011, 0.006, 0.009], toyRed)
      oval(hero, [0.008, 0.012, 0.008], [side * 0.02, 0.024, 0], toyBlue)
    }
    cylinder(hero, 0.0175, 0.0185, 0.006, [0, 0.016, 0], toyYellow)

    // Chubby blue-and-red monster plush sitting on the right side of the headboard shelf
    const plush = group(bed, [0.46, 0.801, -0.875], -0.18)
    oval(plush, [0.072, 0.062, 0.056], [0, 0.058, 0], toyBlue)
    oval(plush, [0.048, 0.038, 0.024], [0, 0.048, 0.042], toyRed)
    oval(plush, [0.034, 0.024, 0.016], [0, 0.076, 0.045], toyCream)
    for (const s of [-1, 1]) {
      oval(plush, [0.022, 0.024, 0.02], [s * 0.048, 0.105, -0.004], toyBlue)
      oval(plush, [0.024, 0.018, 0.024], [s * 0.055, 0.02, 0.026], toyBlue)
      oval(plush, [0.009, 0.009, 0.006], [s * 0.022, 0.085, 0.05], toyCream)
    }
    oval(plush, [0.014, 0.01, 0.008], [0, 0.104, 0.042], toyYellow)

    plush.scale.setScalar(1.32)
    plush.rotation.y = 0.35
    for (const side of pair) {
      oval(plush, [0.0045, 0.006, 0.004], [side * 0.022, 0.085, 0.055], eyes)
      oval(plush, [0.014, 0.024, 0.018], [side * 0.065, 0.055, 0.009], toyBlue)
    }
    smile(plush, 0.063, 0.061, 0.011)
    yield
    if (!quilt) quiltRequest.abort()
    yield* createBedding(bed, track, finish, maxAnisotropy, wake, quilt)
    yield

    // Matching warm-oak nightstand with upper drawer & open lower storage cubby
    const stand = group(root, [1.59, 0, 3.53], Math.PI)
    stand.userData.staticFurniture = true
    const postPositions = [[-0.205, -0.165], [0.205, -0.165], [-0.205, 0.165], [0.205, 0.165]] as const
    for (const [px, pz] of postPositions) {
      box(stand, [0.038, 0.46, 0.038], [px, 0.23, pz], oak, 0.007)
    }
    // Lower cubby floor, side panels, back panel, and upper drawer housing
    box(stand, [0.43, 0.024, 0.35], [0, 0.068, 0], oak, 0.006)
    box(stand, [0.43, 0.19, 0.02], [0, 0.365, -0.168], oakDeep, 0.006)
    for (const sx of [-0.206, 0.206]) {
      box(stand, [0.024, 0.21, 0.33], [sx, 0.36, 0], oak, 0.006)
    }
    box(stand, [0.43, 0.024, 0.35], [0, 0.268, 0], oak, 0.006)
    box(stand, [0.44, 0.175, 0.34], [0, 0.368, -0.004], oak, 0.012)
    box(stand, [0.385, 0.142, 0.022], [0, 0.368, 0.172], oakLight, 0.008)
    box(stand, [0.11, 0.018, 0.018], [0, 0.405, 0.184], oakDeep, 0.006)
    box(stand, [0.476, 0.03, 0.392], [0, 0.472, 0], oakLight, 0.01)

    // Tidy storage basket & stacked comic books tucked inside the open lower cubby
    box(stand, [0.21, 0.105, 0.24], [-0.07, 0.132, 0.01], finish('#8FB379'), 0.016)
    box(stand, [0.19, 0.024, 0.22], [-0.07, 0.188, 0.01], finish('#F3E8D0'), 0.008)

    // Recessed drawer reveal, brass pull and a woven willow basket.
    box(stand, [0.4, 0.156, 0.005], [0, 0.368, 0.167], wood)
    for (const x of [-0.051, 0.051]) {
      cylinder(stand, 0.009, 0.009, 0.03, [x, 0.405, 0.194], brass).rotation.x = Math.PI / 2
    }
    rod(stand, [-0.056, 0.405, 0.209], [0.056, 0.405, 0.209], 0.008, brass)
    const wicker = track(textileTexture(384, 168, maxAnisotropy, ctx => {
      ctx.fillStyle = '#92663F'
      ctx.fillRect(0, 0, 384, 168)
      for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#DFAC65' : '#ECC682'
        ctx.fillRect(x * 48 + (y % 2) * 24, y * 21, 44, 17)
      }
    }))
    mesh(stand, track(new PlaneGeometry(0.194, 0.082)), finish('#FFFFFF', { map: wicker }), [-0.07, 0.132, 0.131])
    box(stand, [0.064, 0.022, 0.01], [-0.07, 0.143, 0.134], wood)
    for (let i = 0; i < 3; i++) {
      const y = 0.096 + i * 0.026
      box(stand, [0.136, 0.024, 0.192], [0.114, y, 0.046], [toyYellow, toyRed, toyBlue][i])
      box(stand, [0.098, 0.013, 0.004], [0.126, y, 0.143], toyCream)
    }

    // Glowing warm round orb lamp + tiny bedside trinkets on top of the nightstand
    cylinder(stand, 0.056, 0.068, 0.024, [-0.03, 0.498, -0.02], toyYellow)
    cylinder(stand, 0.024, 0.032, 0.022, [-0.03, 0.518, -0.02], oak)
    const frosted = track(textileTexture(256, 128, maxAnisotropy, ctx => {
      const fade = ctx.createLinearGradient(0, 0, 0, 128)
      fade.addColorStop(0, '#FFF5DC')
      fade.addColorStop(0.38, '#FFFFFF')
      fade.addColorStop(0.78, '#FFE7BB')
      fade.addColorStop(1, '#D4935B')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 256, 128)
    }))
    const orbMat = finish('#FFF3BE', { style: 'flat', map: frosted })
    ring(stand, 0.063, 0.005, [-0.03, 0.507, -0.02], brass).rotation.x = Math.PI / 2
    orbMat.userData.lampEmissive = true
    oval(stand, [0.106, 0.098, 0.106], [-0.03, 0.608, -0.02], orbMat)

    // Two tiny bedside ceramic trinkets in front of the orb lamp
    const daruma = group(stand, [0.12, 0.487, 0.085], -0.3)
    oval(daruma, [0.026, 0.028, 0.025], [0, 0.026, 0], toyRed)
    oval(daruma, [0.017, 0.013, 0.01], [0, 0.031, 0.018], toyCream)
    const miniCat = group(stand, [-0.14, 0.487, 0.105], 0.28)
    oval(miniCat, [0.028, 0.024, 0.026], [0, 0.023, 0], finish('#DCE5EE'))
    oval(miniCat, [0.016, 0.012, 0.012], [0, 0.04, 0.008], toyRed)

    daruma.scale.setScalar(1.54)
    miniCat.scale.setScalar(1.48)
    miniCat.position.x = -0.163
    miniCat.rotation.y = 0.52
    daruma.rotation.y = 0.1
    for (const side of pair) {
      oval(daruma, [0.003, 0.004, 0.002], [0.007 * side, 0.032, 0.027], eyes)
      oval(miniCat, [0.003, 0.004, 0.002], [0.01 * side, 0.025, 0.025], eyes)
      cylinder(miniCat, 0.002, 0.01, 0.019, [side * 0.016, 0.046, 0], toyCream).rotation.z = -side * 0.24
    }
    smile(miniCat, 0.016, 0.025, 0.005)
    smile(daruma, 0.024, 0.027, 0.005)
    const bedsideLight = track(new PointLight('#FFC573', 1.3, 3.2, 1.5))
    bedsideLight.position.set(-0.03, 0.68, 0.08)
    stand.add(bedsideLight)
    return { light: bedsideLight, orbMat }
  }

  let quilt: BakedQuilt | undefined
  const quiltRequest = new AbortController()
  track({ dispose: () => quiltRequest.abort() })
  void loadQuilt(quiltRequest.signal).then(result => { quilt = result })

  makeChair()
  yield
  const aoMap = loungeRug(root, track, finish, maxAnisotropy, wake)
  const sofa = createSofa(root, track, finish, aoMap, maxAnisotropy)
  yield
  createLounge(root, track, finish, maxAnisotropy)
  yield
  createLoungePlushies(root, sofa, track, finish, maxAnisotropy)
  yield
  const { globe, globeSphere } = makeGlobe(makeCredenza())
  const floorLamp = makeFloorLamp()
  yield
  createLandscape(root, track, finish, maxAnisotropy)
  createReadingRug(root, track, finish, maxAnisotropy)
  const shiroLamp = createShiroLamp(root, track, finish, maxAnisotropy)
  yield
  const bedsideLamp = yield* makeBed()
  return { root, floorLamp, globe, globeSphere, shiroLamp, bedsideLamp }
}
