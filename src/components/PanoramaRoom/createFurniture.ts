import {
  CatmullRomCurve3, Group, LatheGeometry, MeshToonMaterial, Object3D,
  PointLight, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Texture,
} from 'three'
import { createLounge } from './createLounge'
import { createBedding } from './createBedding'
import { createLoungePlushies } from './createLoungePlushies'
import { roomModel, type Track, type XYZ } from './roomModel'
import { readingLamp, readingSeat, roomPalette } from './roomPalette'
import type { RoomFinish } from './roomToon'

type Finish = MeshToonMaterial

export function createFurniture(track: Track, finish: RoomFinish, globeMap: Texture, maxAnisotropy: number, wake: () => void) {
  const root = new Group()
  const { group, mesh, box, rounded, rod, oval, cylinder } = roomModel(track, finish)
  const wood = finish(roomPalette.wood)
  const brass = finish(roomPalette.brass)
  const terra = finish('#C27E66')
  const oat = finish('#F2DDB4')
  const upholstery = finish(roomPalette.upholstery)

  function curve(parent: Object3D, points: XYZ[], radius: number, material: Finish) {
    const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    return mesh(parent, track(new TubeGeometry(path, Math.max(8, points.length * 3), radius, 6, false)), material, [0, 0, 0])
  }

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
    for (const x of [-0.195, 0.195]) {
      for (const z of [-0.17, 0.17]) {
        foot(chair, [x * 1.12, 0, z * 1.12], [x, 0.44, z], 0.018, 0.029, wood)
      }
      rod(chair, [x, 0.415, -0.17], [x, 0.85, -0.26], 0.026, wood)
      rod(chair, [x, 0.19, -0.19], [x, 0.19, 0.19], 0.013, wood)
    }
    box(chair, [0.49, 0.049, 0.45], [0, 0.435, 0], wood, 0.022)
    box(chair, [0.48, 0.09, 0.44], [0, 0.485, 0.012], upholstery, 0.041)

    const backGeo = track(rounded([0.48, 0.25, 0.078], 0.036).clone())
    const verts = backGeo.getAttribute('position')
    for (let i = 0; i < verts.count; i++) {
      verts.setZ(i, verts.getZ(i) + 0.052 * (verts.getX(i) / 0.24) ** 2)
    }
    backGeo.computeVertexNormals()
    const back = mesh(chair, backGeo, upholstery, [0, 0.77, -0.24])
    back.rotation.x = -0.15
  }

  function makeSofa() {
    // Chunky tufted sofa (reference: modular black leather sofa) built from a grid of plump pads,
    // so the toon outline draws the tuft seams naturally.
    const sofa = group(root, [0, 0, -3.13])
    const leather = finish(roomPalette.sofa)
    const leatherDeep = finish(roomPalette.sofaShade)
    box(sofa, [2.62, 0.17, 0.94], [0, 0.135, 0], leatherDeep, 0.06)
    for (const x of [-1.2, 1.2]) for (const z of [-0.36, 0.36]) {
      cylinder(sofa, 0.026, 0.022, 0.05, [x, 0.025, z], wood)
    }
    box(sofa, [2.04, 0.62, 0.16], [0, 0.52, -0.39], leatherDeep, 0.06)

    const cols = 6
    const innerW = 2.04
    const padW = innerW / cols
    for (let c = 0; c < cols; c++) {
      const x = -innerW / 2 + padW * (c + 0.5) + (c < 3 ? -0.006 : 0.006)
      for (const [z, d] of [[-0.12, 0.34], [0.22, 0.34]] as const) {
        box(sofa, [padW - 0.012, 0.17, d - 0.012], [x, 0.3, z + 0.04], leather, 0.075)
      }
      for (const [y, back] of [[0.5, -0.27], [0.74, -0.3]] as const) {
        const pad = box(sofa, [padW - 0.012, 0.25, 0.2], [x, y, back], leather, 0.085)
        pad.rotation.x = -0.1
      }
    }
    for (const side of [-1, 1]) {
      box(sofa, [0.29, 0.58, 0.94], [side * 1.165, 0.34, 0], leather, 0.13)
      box(sofa, [0.3, 0.16, 0.94], [side * 1.165, 0.61, 0], leather, 0.08)
    }

    return sofa
  }

  function makeFloorLamp() {
    const lamp = group(root, [...readingLamp])
    cylinder(lamp, 0.195, 0.213, 0.045, [0, 0.023, 0], wood)
    cylinder(lamp, 0.12, 0.138, 0.021, [0, 0.055, 0], brass)
    cylinder(lamp, 0.019, 0.028, 1.27, [0, 0.700, 0], wood)
    cylinder(lamp, 0.021, 0.023, 0.15, [0, 1.36, 0], brass)
    const shadeMat = finish('#F4D9A9', {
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
    ring(lamp, 0.245, 0.008, [0, 1.39, 0], oat).rotation.x = Math.PI / 2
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
    return group(cabinet, [0.73, 0.738, 0])
  }

  function addProjectionProps() {
    const red = finish('#E8473B')
    const yellow = finish('#F7C531')
    const cream = finish('#FFFAF0')
    const carton = group(root, [-1.58, 0, 3.43], Math.PI + 0.18)
    box(carton, [0.33, 0.40, 0.22], [0, 0.20, 0], red, 0.018)
    box(carton, [0.34, 0.027, 0.23], [0, 0.40, 0], cream, 0.01)
    box(carton, [0.24, 0.15, 0.008], [0, 0.24, 0.112], yellow, 0.004)
    for (const [x, y] of [[-0.042, 0.236], [0.035, 0.255]] as const) {
      oval(carton, [0.034, 0.030, 0.007], [x, y, 0.118], wood)
      oval(carton, [0.007, 0.007, 0.006], [x + 0.008, y + 0.007, 0.124], cream)
    }

    const slippers = group(root, [-1.96, 0, 3.50], Math.PI - 0.24)
    const sole = finish('#AD4938')
    for (const [x, z, angle] of [[-0.094, -0.04, -0.13], [0.086, 0.02, 0.11]] as const) {
      const shoe = group(slippers, [x, 0, z], angle)
      box(shoe, [0.146, 0.028, 0.285], [0, 0.014, 0], sole, 0.014)
      oval(shoe, [0.063, 0.023, 0.134], [0, 0.03, 0], cream)
      oval(shoe, [0.071, 0.068, 0.086], [0, 0.044, 0.060], red)
    }

    const floorCushion = box(root, [0.49, 0.15, 0.35], [-2.36, 0.078, 3.30], finish(roomPalette.sofa), 0.072)
    floorCushion.rotation.y = -0.22
  }

  function makeGlobe(support: Object3D) {
    const globe = group(support, [0, 0, 0])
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

  function makeNotebookShelf() {
    const shelf = group(root, [-3.64, 2.04, 2.68], Math.PI / 2)
    box(shelf, [0.94, 0.046, 0.29], [0, 0, 0], wood)
    for (const x of [-0.33, 0.33]) {
      rod(shelf, [x, -0.16, -0.13], [x, -0.018, 0.085], 0.014, brass)
    }
    const covers = [upholstery, terra]
    covers.forEach((cover, i) => {
      const book = group(shelf, [-0.17 + i * 0.022, 0.027 + i * 0.05, 0], 0.05 - i * 0.17)
      box(book, [0.34, 0.03, 0.19], [0, 0.021, 0], oat)
      for (const y of [0.004, 0.042]) box(book, [0.35, 0.008, 0.20], [0, y, 0], cover, 0.003)
    })
    cylinder(shelf, 0.087, 0.064, 0.14, [0.24, 0.094, 0], terra)
    const leaves = finish('#527E57')
    for (let i = 0; i < 7; i++) {
      const stem = group(shelf, [0.24, 0.16, 0], i * 2.4)
      const height = 0.10 + (i % 3) * 0.025
      rod(stem, [0, 0, 0], [0.055, height, 0], 0.004, leaves)
      oval(stem, [0.035, 0.065, 0.018], [0.065, height, 0], leaves).rotation.z = -0.65
    }
  }

  function makeReadingNook() {
    const seat = group(root, [...readingSeat])
    oval(seat, [0.59, 0.11, 0.55], [0, 0.103, 0], oat)
    const welt = ring(seat, 0.559, 0.008, [0, 0.109, 0], oat)
    welt.rotation.x = Math.PI / 2
    welt.scale.y = 0.95
    const cat = group(root, [readingSeat[0] - 0.16, 0.026, readingSeat[2] + 0.75], 1.94)
    const catMat = finish('#FFF1D5')
    oval(cat, [0.114, 0.113, 0.111], [0, 0.112, -0.006], catMat)
    oval(cat, [0.107, 0.088, 0.086], [0, 0.232, 0.022], catMat)
    for (const side of [-1, 1]) {
      const ear = cylinder(cat, 0.003, 0.043, 0.076, [side * 0.065, 0.303, 0.018], catMat)
      ear.rotation.z = -side * 0.27
      oval(cat, [0.030, 0.019, 0.042], [side * 0.052, 0.022, 0.074], catMat)
      oval(cat, [0.0065, 0.009, 0.005], [side * 0.041, 0.239, 0.101], wood)
    }
    oval(cat, [0.009, 0.006, 0.006], [0, 0.219, 0.108], terra)
    curve(cat, [[0.071, 0.071, -0.04], [0.126, 0.08, -0.07], [0.142, 0.154, -0.072], [0.115, 0.166, -0.06]], 0.019, catMat)
    return cat
  }

  function makeBed() {
    // Grow the bed toward the room while keeping the headboard and outer rail clear of the walls.
    const bed = group(root, [2.80, 0, 2.60], Math.PI)
    bed.scale.setScalar(1.18)
    const oak = finish('#C89058')
    const oakLight = finish('#D7A068')
    const oakDeep = finish('#A9723F')
    const sheetMat = finish('#FAF4E6', { emissive: '#FFF5E4', emissiveIntensity: 0.07 })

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

    // Plush warm-ivory fitted-sheet mattress sitting low in the oak frame
    box(bed, [1.46, 0.22, 1.71], [0, 0.282, 0.065], sheetMat, 0.068)

    // Cute mini figurines & plush accents arranged along the headboard display ledge
    const dinoGreen = finish('#6FB07F')
    const toyRed = finish('#DF4E42')
    const toyBlue = finish('#4B88C8')
    const toyYellow = finish('#F4C246')
    const toyCream = finish('#FFF2DC')

    // Little green Waniyama-san / frog collectible on the far left of the ledge
    const frog = group(bed, [-0.67, 0.801, -0.845], 0.22)
    oval(frog, [0.028, 0.026, 0.026], [0, 0.024, 0], dinoGreen)
    oval(frog, [0.022, 0.016, 0.018], [0, 0.018, 0.012], toyCream)
    for (const s of [-1, 1]) oval(frog, [0.009, 0.01, 0.009], [s * 0.014, 0.046, 0.006], dinoGreen)

    // Tiny Action-Kamen hero figurine beside the leaning comic cards
    const hero = group(bed, [-0.14, 0.801, -0.838], -0.15)
    cylinder(hero, 0.016, 0.018, 0.036, [0, 0.018, 0], toyBlue)
    oval(hero, [0.019, 0.018, 0.018], [0, 0.048, 0], toyCream)
    oval(hero, [0.02, 0.012, 0.019], [0, 0.056, -0.002], toyBlue)
    oval(hero, [0.006, 0.008, 0.005], [0.008, 0.063, 0.012], toyRed)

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

    createBedding(bed, track, finish, maxAnisotropy)

    // Matching warm-oak nightstand with upper drawer & open lower storage cubby
    const stand = group(root, [1.59, 0, 3.53], Math.PI)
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
    box(stand, [0.13, 0.026, 0.18], [0.115, 0.094, 0.02], toyYellow, 0.005)
    box(stand, [0.125, 0.024, 0.175], [0.112, 0.119, 0.025], toyRed, 0.005)

    // Glowing warm round orb lamp + tiny bedside trinkets on top of the nightstand
    cylinder(stand, 0.056, 0.068, 0.024, [-0.03, 0.498, -0.02], toyYellow)
    cylinder(stand, 0.024, 0.032, 0.022, [-0.03, 0.518, -0.02], oak)
    const orbMat = finish('#FFF3BE', { style: 'flat' })
    orbMat.userData.lampEmissive = true
    oval(stand, [0.106, 0.098, 0.106], [-0.03, 0.608, -0.02], orbMat)

    // Two tiny bedside ceramic trinkets in front of the orb lamp
    const daruma = group(stand, [0.12, 0.487, 0.085], -0.3)
    oval(daruma, [0.026, 0.028, 0.025], [0, 0.026, 0], toyRed)
    oval(daruma, [0.017, 0.013, 0.01], [0, 0.031, 0.018], toyCream)
    const miniCat = group(stand, [-0.14, 0.487, 0.105], 0.28)
    oval(miniCat, [0.028, 0.024, 0.026], [0, 0.023, 0], finish('#DCE5EE'))
    oval(miniCat, [0.016, 0.012, 0.012], [0, 0.04, 0.008], toyRed)

    const bedsideLight = track(new PointLight('#FFC573', 1.3, 3.2, 1.5))
    bedsideLight.position.set(-0.03, 0.68, 0.08)
    stand.add(bedsideLight)
    return { light: bedsideLight, orbMat }
  }

  makeChair()
  const sofa = makeSofa()
  const sofaLamp = createLounge(root, track, finish, maxAnisotropy, wake)
  sofaLamp.shade.userData.lampEmissive = true
  createLoungePlushies(root, sofa, track, finish, maxAnisotropy)
  const { globe, globeSphere } = makeGlobe(makeCredenza())
  addProjectionProps()
  const floorLamp = makeFloorLamp()
  makeNotebookShelf()
  const cat = makeReadingNook()
  const bedsideLamp = makeBed()
  return { root, floorLamp, globe, globeSphere, cat, bedsideLamp, sofaLamp }
}
