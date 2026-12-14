import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Mesh,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

// A cutaway in local metres. The camera can pass through the opening above the desk.
export const windowTarget = new Vector3(1.017, 2.164, -1.8)

export function makeMiniature() {
  const vertices: number[] = [], normals: number[] = [], colors: number[] = []
  const wood = 0xad6444, honey = 0xf4b979, dark = 0x573449, cream = 0xffedcb
  const green = 0x419184, coral = 0xf47553, blue = 0x5075a5, gold = 0xffbd49
  const wall = 0xffdfb3
  const cube = new BoxGeometry()
  const ball = new SphereGeometry(1, 12, 8)
  const rod = new CylinderGeometry(1, 1, 1, 32)
  const v = new Vector3()
  const rotation = new Euler()

  // Bake the props into one draw call. Negative colours mark self-lit surfaces.
  function stamp(shape: BufferGeometry, paint: number, x: number, y: number, z: number,
    w: number, h: number, d: number, rz = 0, ry = 0) {
    const { position, normal } = shape.attributes
    const rgb = Math.abs(paint)
    const gain = paint < 0 ? -1 / 255 : 1 / 255
    rotation.set(0, ry, rz)
    for (let i = 0; i < (shape.index?.count ?? position.count); i++) {
      const j = shape.index ? shape.index.getX(i) : i
      v.fromBufferAttribute(position, j)
      v.set(v.x * w, v.y * h, v.z * d).applyEuler(rotation)
      vertices.push(v.x + x, v.y + y, v.z + z)
      v.fromBufferAttribute(normal, j)
      v.set(v.x / w, v.y / h, v.z / d).normalize().applyEuler(rotation)
      normals.push(v.x, v.y, v.z)
      colors.push((rgb >> 16) * gain, ((rgb >> 8) & 255) * gain, (rgb & 255) * gain)
    }
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
    if (!r) return stamp(cube, c, x, y, z, w, h, d)
    const shape = new RoundedBoxGeometry(w, h, d, 2, r)
    stamp(shape, c, x, y, z, 1, 1, 1)
    shape.dispose()
  }
  function dot(c: number, x: number, y: number, z: number, r: number) {
    stamp(ball, c, x, y, z, r, r, r)
  }
  function plant(x: number, y: number, z: number, size: number) {
    stamp(rod, coral, x, y + size * .5, z, size * .55, size, size * .55)
    stamp(rod, honey, x, y + size * .9, z, size * .63, .22 * size, size * .63)
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, reach = size * (.25 + .06 * i)
      stamp(ball, i % 2 ? 0x76b867 : green, x + Math.cos(a) * reach, y + size * (2 - i * .095),
        z - Math.sin(a) * reach, size * .27, size * .86, size * .17, -.15 - i * .13, a)
    }
  }

  // Floating plinth, inlaid luminous edge and staggered pine boards.
  box(dark, 0, -.2, 0, 4.58, .29, 3.78, .09)
  box(-0xffbc68, 0, -.145, 0, 4.59, .023, 3.79)
  box(wood, 0, -.07, 0, 4.61, .12, 3.81)
  for (let i = 0; i < 12; i++) {
    const split = (i * 7 % 11 - 5) * .28
    const z = 1.725 - i * .31
    box(i % 2 ? 0xe6a069 : honey, split / 2 - 1.125, -.01, z, 2.244 + split, .04, .305)
    box(i % 3 ? 0xefaa6d : honey, split / 2 + 1.125, -.01, z, 2.244 - split, .04, .305)
  }
  box(wall, -2.23, 1.44, 0, .14, 2.88, 3.76)
  box(wall, 0, .54, -1.8, 4.4, 1.08, .14)
  box(wall, 0, 2.74, -1.8, 4.4, .28, .14)
  box(wall, -1.39, 1.84, -1.8, 1.66, 1.52, .14)
  box(wall, 2.014, 1.84, -1.8, .43, 1.52, .14)
  for (const y of [.09, 2.88]) {
    box(wood, -2.21, y, 0, .2, .095, 3.79)
    box(wood, 0, y, -1.8, 4.51, .095, .19)
  }
  box(wood, -2.223, 1.44, 1.855, .18, 2.89, .08)
  box(wood, 2.223, 1.44, -1.8, .08, 2.89, .18)

  // Window, open curtains and tiny lights on a scalloped cord.
  for (const y of [1.085, 2.6]) box(wood, .62, y, -1.718, 2.52, .085, .12)
  for (const side of [-1, 1]) {
    box(wood, .62 + 1.18 * side, 1.84, -1.71, .085, 1.55, .11)
    for (let i = 0; i < 6; i++) {
      stamp(rod, i % 2 ? 0xfec573 : 0xffde99, .62 + side * (.96 + i * .087), 1.8,
        -1.56 + .025 * (i % 2), .071, 1.78 + (i % 3) * .02, .08)
    }
  }
  box(dark, .62, 2.72, -1.56, 3, .03, .03)
  for (let i = 0; i < 40; i++) {
    const t = i / 40, y = 2.76 - .24 * Math.sin(t * Math.PI)
    box(wood, -2.103, y, 1.78 - 3.45 * t, .015, .018, .092)
    if (i % 4 === 2) dot(-0xffeea1, -2.095, y - .048, 1.78 - 3.45 * t, .044)
  }

  // Bed, folded quilt and framed prints.
  box(wood, -1.42, .21, .66, 1.35, .38, 2.25, .06)
  box(cream, -1.42, .46, .66, 1.36, .23, 2.24, .11)
  box(0xe9923e, -1.42, .52, .95, 1.42, .33, 1.71, .14)
  for (const z of [1.39, 1.48, 1.57]) box(cream, -1.42, .688, z, 1.17, .012, .031)
  box(honey, -1.42, .67, .19, 1.39, .15, .31, .07)
  box(cream, -1.42, .65, -.17, 1, .23, .42, .11)

  // A curled calico, facing the open corner.
  stamp(ball, cream, -1.55, .81, .83, .36, .211, .32)
  stamp(ball, 0xdb8352, -1.64, .866, .86, .269, .166, .249)
  stamp(ball, dark, -1.8, .825, .78, .14, .14, .18)
  stamp(ball, cream, -1.31, .858, .91, .234, .176, .21)
  const ear = new CylinderGeometry(.01, .094, .172, 4)
  for (const side of [-1, 1]) {
    const x = -1.31 + side * .128
    stamp(ear, side < 0 ? dark : 0xdb8352, x, 1.016, .9, 1, 1, 1, -.21 * side)
    stamp(ball, dark, -1.31 + side * .096, .856, 1.101, .044, .012, .011, -.14 * side, side * .43)
    stamp(ball, cream, x, .74, 1.069, .087, .059, .09)
  }
  dot(coral, -1.31, .828, 1.118, .021)
  stamp(ball, 0xdb8352, -1.681, .752, 1.088, .253, .073, .081, 0, -.29)
  dot(cream, -1.49, .754, 1.146, .073)
  for (const [i, tint] of [blue, coral, green].entries()) {
    const z = -.12 + .68 * i
    box(dark, -2.11, 1.78, z, .08, .74, .53)
    box(cream, -2.06, 1.78, z, .03, .68, .48)
    box(tint, -2.04, 1.78, z, .02, .56, .38)
    stamp(ball, gold, -2.025, 1.87, z, .015, .11, .11)
    box(cream, -2.025, 1.59, z, .01, .014, .22)
  }
  box(wood, -1.48, .31, -1.08, .93, .62, .64, .045)
  box(honey, -1.48, .62, -1.08, 1, .07, .7)
  dot(-0xffdf82, -1.5, .892, -1.08, .23)
  box(wood, -1.42, 1.86, -1.5, 1.12, .055, .46)
  for (let i = 0; i < 6; i++) {
    const height = .24 + (i * 7 % 5) * .05
    box([blue, coral, cream, green][i % 4], -1.89 + i * .099, 1.89 + height / 2, -1.49, .092, height, .26)
  }
  plant(-1.09, 1.89, -1.5, .15)

  // Desk with a little blue screen and reading chair.
  box(honey, .66, .88, -1.18, 2.67, .12, .91, .04)
  for (const x of [-.56, 1.87]) box(wood, x, .435, -1.18, .115, .85, .78)
  box(wood, 1.59, .442, -1.18, .62, .82, .77)
  for (let i = 0; i < 3; i++) {
    box(honey, 1.59, .186 + .26 * i, -.78, .55, .235, .06, .02)
    box(dark, 1.59, .186 + .26 * i, -.73, .16, .035, .05)
  }
  box(dark, .53, 1.07, -1.27, .105, .25, .08)
  box(cream, .53, 1.39, -1.27, 1.06, .64, .088, .044)
  box(-0x76bcee, .53, 1.406, -1.221, .964, .506, .01)
  stamp(ball, -0xffef9d, .77, 1.48, -1.212, .086, .086, .01)
  for (const x of [.34, .73]) stamp(ball, green, x, 1.22, -1.207 + x * .01, .28, .097, .01)
  box(green, .53, .95, -.94, 1.15, .02, .345)
  box(cream, .46, .98, -.94, .69, .06, .236, .027)
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
    box(i === 0 || i === 9 ? coral : honey, .174 + i * .063, 1.014, -1.006 + .066 * j, .052, .017, .053)
  }
  plant(1.65, .94, -1.16, .22)
  dot(coral, -.352, 1.04, -1.02, .115)
  stamp(ball, green, -.323, 1.169, -1.02, .058, .026, .023, .47)
  for (const x of [.25, .83]) for (const z of [-.49, .02]) box(wood, x, .26, z, .065, .5, .065)
  box(green, .54, .51, -.23, .77, .16, .7, .07)
  box(wood, .54, .81, .074, .66, .63, .078, .035)
  box(green, .54, 1.04, .08, .72, .382, .135, .064)
  for (const x of [.34, .54, .74]) dot(gold, x, 1.04, .148, .022)
  plant(1.8, .02, 1.28, .34)
  for (const [i, c] of [green, cream, 0xe7b988, cream].entries()) {
    stamp(rod, c, .45, .028 + i * .009, .96, .955 - i * .083, .018, .753 - i * .063)
  }
  for (const side of [-1, 1]) {
    stamp(cube, cream, .43 + side * .149, .113, .98, .3, .055, .401, .16 * side, -.17)
    for (let i = 0; i < 5; i++) {
      stamp(cube, 0xb09272, .43 + side * .144 - .01 * i, .145, .873 + i * .05, .194, .005, .009, .16 * side, -.17)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const material = new ShaderMaterial({
    vertexColors: true,
    uniforms: { height: { value: -1 }, daylight: { value: 0 }, sky: { value: new Vector3() } },
    vertexShader: `
      varying vec3 p, albedo, n;
      void main() {
        p = position;
        n = normal;
        albedo = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform float height, daylight;
      uniform vec3 sky;
      varying vec3 p, albedo, n;
      void main() {
        float edge = height - p.y - .16 * p.x - .1 * p.z;
        if (edge < 0.) discard;
        vec3 light = vec3(.39, .38, .54) + daylight * vec3(.28, .22, .17);
        light += .23 * dot(n, vec3(.45,.87,.23));
        float lamp = distance(p, vec3(-1.5, .89, -1.08));
        light += vec3(1.,.62,.22) * 1.45 / (.8 + 3.8 * lamp * lamp);
        float windowLight = distance(p, vec3(.62,2.,-1.8));
        light += sky * 1.3 / (1. + windowLight * windowLight);
        // Soft contact shadows on the boards, rug, bedding and desktop.
        if (n.y > .9 && p.y < .1) {
          light *= .61 + .39 * smoothstep(-.92, -.44, p.z);
          light *= .44 + .56 * smoothstep(-.8, -.53, p.x);
          vec2 legs = abs(p.xz - vec2(.54,-.235)) - vec2(.29,.255);
          light *= 1. - .49 * exp(-11. * length(legs));
          light *= .57 + .43 * smoothstep(.16,.43,distance(p.xz,vec2(1.8,1.28)));
          light *= .61 + .39 * smoothstep(.18,.4,length((p.xz - vec2(.43,.98)) * vec2(.8,1.)));
          float rim = length((p.xz - vec2(.45,.96)) * vec2(1.,1.27));
          if (p.y < .015) light *= .62 + .38 * smoothstep(.95,1.06,rim);
        }
        if (abs(p.y - .685) < .002) {
          light *= .46 + .54 * smoothstep(.27,.54,distance(p.xz,vec2(-1.54,.9)));
        }
        if (abs(p.y - .94) < .002) {
          light *= .54 + .46 * smoothstep(.1,.31,distance(p.xz,vec2(1.65,-1.16)));
          light *= .57 + .43 * smoothstep(.05,.21,distance(p.xz,vec2(-.352,-1.02)));
        }
        vec3 paint = albedo;
        if (abs(p.x + 2.16) < .001 || abs(p.z + 1.73) < .001) {
          vec2 wall = vec2(p.x + p.z, p.y);
          float motif = length(fract(wall * 5.) - .5);
          paint *= 1. - .13 * (1. - smoothstep(.045,.085,motif));
          light *= .75 + .25 * smoothstep(0.,.73,p.y);
          if (p.x < -2.15) {
            float cord = 2.712 - .24 * sin((1.78 - p.z) * .91);
            vec2 bulb = vec2(p.y - cord, mod(1.78 - p.z,.345) - .1725);
            light += vec3(.6,.29,.04) * exp(-8. * length(bulb));
          }
        }
        vec3 c = paint.r < 0. ? -paint : paint * light;
        c += vec3(1.,.65,.24) * exp(-14. * edge);
        c += vec3(.42,.21,.04) * exp(-4. * lamp);
        gl_FragColor = vec4(c,1.);
      }`,
  })
  const mesh = new Mesh(geometry, material)
  const sampler = new MeshSurfaceSampler(mesh).build()
  return { mesh, sampler }
}
