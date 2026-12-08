import {
  BufferAttribute, BufferGeometry, Color, MathUtils, PerspectiveCamera, Points, Scene,
  ShaderMaterial, WebGLRenderer,
} from 'three'
import type { LightingTheme } from '../../config/roomZones'

const count = 16000
const random = MathUtils.randFloat
const pick = <T,>(values: readonly T[]) => values[Math.floor(Math.random() * values.length)]

function sampleWord(word: string) {
  const mask = document.createElement('canvas')
  mask.width = 1200
  mask.height = 300
  const ctx = mask.getContext('2d')
  if (!ctx) throw new Error('Text sampling unavailable')
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'italic 600 230px Georgia, "Songti SC", serif'
  ctx.fillText(word, 600, 150)
  const pixels = ctx.getImageData(0, 0, 1200, 300).data
  const samples: number[] = []
  for (let y = 0; y < 300; y += 2) {
    for (let x = 0; x < 1200; x += 2) {
      const i = y * 1200 + x
      if (pixels[i * 4 + 3] > 140) samples.push(i)
    }
  }
  if (!samples.length) throw new Error('Empty word mask')
  return samples
}

type RoomPoint = [number, number, number, number]

function sampleRoom(): RoomPoint[] {
  const points: RoomPoint[] = []
  const oak = 0xd9b284, walnut = 0x9a6a44, cream = 0xfffdf6, oat = 0xe4d2b0, gold = 0xf2b84b

  function box(x: number, y: number, z: number, w: number, h: number, d: number, n: number, color: number) {
    for (let i = 0; i < n; i++) {
      const face = Math.floor(Math.random() * 6)
      const axis = Math.floor(face / 2)
      const side = face % 2 ? .5 : -.5
      points.push([
        x + w * (axis === 0 ? side : random(-.5, .5)),
        y + h * (axis === 1 ? side : random(-.5, .5)),
        z + d * (axis === 2 ? side : random(-.5, .5)), color,
      ])
    }
  }

  function sphere(x: number, y: number, z: number, radius: number, n: number, color: number) {
    for (let i = 0; i < n; i++) {
      const angle = random(0, Math.PI * 2)
      const height = random(-1, 1)
      const ring = radius * Math.sqrt(1 - height * height)
      points.push([x + Math.cos(angle) * ring, y + height * radius, z + Math.sin(angle) * ring, color])
    }
  }

  function frame(x: number, y: number, z: number, w: number, h: number, n: number, color: number, side = false) {
    for (let i = 0; i < n; i++) {
      const horizontal = Math.random() < w / (w + h)
      const across = horizontal ? random(0, w) : (Math.random() < .5 ? 0 : w)
      const up = horizontal ? (Math.random() < .5 ? 0 : h) : random(0, h)
      points.push([x + (side ? 0 : across), y + up, z + (side ? across : 0), color])
    }
  }

  for (let i = 0; i < 4200; i++) {
    const x = random(-2, 2)
    points.push([x, -1.2, random(-1.6, 1.6), Math.floor((x + 2) / .4) % 2 ? oak : 0xc79b6c])
  }
  for (let i = 0; i < 1900; i++) {
    points.push([random(-2, 2), random(-1.2, 1.3), -1.6, 0xf1e6d2])
    points.push([-2, random(-1.2, 1.3), random(-1.6, 1.6), oat])
  }

  // Bed, pillows and bedside lamp.
  box(-1.15, -1.07, -.97, 1.66, .26, 1.24, 420, walnut)
  box(-1.12, -.84, -.97, 1.6, .22, 1.2, 760, 0x2f6b63)
  box(-1.75, -.66, -1.25, .34, .12, .5, 130, cream)
  box(-1.75, -.66, -.7, .34, .12, .5, 130, oat)
  box(-.1, -1, -1.4, .34, .4, .34, 260, walnut)
  sphere(-.1, -.68, -1.4, .14, 170, gold)

  for (const x of [-1.5, -.95, -.4]) frame(x, .15, -1.58, .45, .5, 140, cream)
  frame(-1.98, -.2, 0, 1, 1, 220, gold, true)
  box(1.35, -.8, -1.25, 1.1, .06, .55, 330, walnut)
  for (const x of [.85, 1.85]) box(x, -1, -1.25, .06, .4, .5, 100, walnut)

  // Concentric rug stitching, the boy and the cat in the foreground.
  for (const [rx, rz, n, color] of [[.85, .6, 520, cream], [.5, .35, 300, oat]]) {
    for (let i = 0; i < n; i++) {
      const a = random(0, 2 * Math.PI)
      points.push([-.8 + Math.cos(a) * rx, -1.19, .95 + Math.sin(a) * rz, color])
    }
  }
  sphere(-.8, -.55, .95, .17, 280, 0xf6d2b0)
  sphere(-.8, -.44, .95, .19, 260, gold)
  box(-.8, -.85, .95, .3, .36, .22, 330, 0x2b3f6b)
  box(-.8, -1.1, .95, .5, .1, .3, 150, oat)
  box(-.3, -1.08, 1.1, .2, .2, .2, 120, cream)
  sphere(-.3, -.94, 1.1, .09, 70, cream)
  return points
}

function particleGeometry(word: string) {
  const glyphs = sampleWord(word)
  const room = sampleRoom()
  const positions = new Float32Array(count * 3)
  const text = new Float32Array(count * 3)
  const model = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 3)
  const roomColors = new Uint8Array(count * 3)
  function rgb(bytes: Uint8Array, offset: number, hex: number) {
    bytes[offset] = hex >> 16
    bytes[offset + 1] = (hex >> 8) & 255
    bytes[offset + 2] = hex & 255
  }
  for (let i = 0; i < count; i++) {
    const k = i * 3
    const pixel = pick(glyphs)
    const [x, y, z, color] = room[i] ?? pick(room)
    positions.set([random(-8, 8), random(-4.5, 4.5), random(-5, 4)], k)
    text.set([((pixel % 1200) - 600) * 7.6 / 1200, (150 - Math.floor(pixel / 1200)) * 1.9 / 300, random(-.28, .28)], k)
    model.set([x, y, z], k)
    seeds.set([Math.random(), Math.random(), Math.random()], k)
    rgb(roomColors, k, color)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('aText', new BufferAttribute(text, 3))
  geometry.setAttribute('aRoom', new BufferAttribute(model, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 3))
  geometry.setAttribute('aRoomColor', new BufferAttribute(roomColors, 3, true))
  return geometry
}

export function createIntroParticles(canvas: HTMLCanvasElement, word: string) {
  const geometry = particleGeometry(word)
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(45, 1, .1, 100)
  const uniforms = {
    uWord: { value: 0 }, uRoom: { value: 0 }, uTime: { value: 0 },
    uFit: { value: 1 }, uSize: { value: 36 }, uSweep: { value: -6 },
    uSky: { value: new Color() }, uSun: { value: new Color() },
    uRay: { value: new Color() }, uDust: { value: new Color() }, uAmbient: { value: 1 },
  }
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float uWord, uRoom, uTime, uFit, uSize, uSweep;
      uniform vec3 uSky, uSun, uRay, uDust;
      uniform float uAmbient;
      attribute vec3 aText, aRoom, aSeed, aRoomColor;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float word = smoothstep(aSeed.x * .45, aSeed.x * .45 + .55, uWord);
        float room = smoothstep(aSeed.y * .45, aSeed.y * .45 + .55, uRoom);
        vec3 p = mix(mix(position, aText * uFit, word), aRoom * uFit, room);
        float motion = word * (1. - word) + room * (1. - room);
        float angle = motion * 7. * (aSeed.z - .5);
        p.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p.xz;
        vec3 noise = vec3(sin(uTime * .9 + aSeed.z * 40. + p.y * 1.3),
                          cos(uTime * .8 + aSeed.x * 37. + p.x * 1.1),
                          sin(uTime * .7 + aSeed.y * 29. + p.z));
        p += noise * (motion * 1.5 + (1. - word) * .3 + .012) * mix(1., uFit, word);
        float sweep = (1. - smoothstep(0., .9, abs(p.x / uFit - uSweep))) * word * (1. - room);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * (.55 + aSeed.z * .9) * (1. + motion * 2. + sweep * 1.4)
                             * mix(1., uFit, word) / max(.1, -mv.z), 1., 100.);
        float glint = smoothstep(.72, .98, aSeed.z);
        vec3 dust = mix(mix(uSky, uSun, aSeed.x), uDust, glint);
        vec3 lettering = mix(mix(uSun, uRay, aSeed.y), uDust, glint);
        vec3 roomLight = mix(vec3(1.), mix(uSky, uSun, .4), .55) * (.52 + .5 * uAmbient);
        // Keep a pool of lamplight around the sampled bedside lamp as daylight fades.
        vec3 toLamp = aRoom - vec3(-.1, -.68, -1.4);
        float lamp = exp(-2. * dot(toLamp, toLamp)) * (1. - .75 * uAmbient);
        vec3 miniature = mix(aRoomColor * roomLight, aRoomColor * uDust + .15 * uDust, lamp);
        vColor = mix(mix(dust, lettering, word), miniature, room) + .48 * uRay * sweep;
        vAlpha = .62 + .38 * aSeed.x;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - .5);
        if (d > .5) discard;
        gl_FragColor = vec4(vColor, (1. - smoothstep(.12, .5, d)) * vAlpha);
      }`,
  })
  const cloud = new Points(geometry, material)
  cloud.frustumCulled = false
  scene.add(cloud)
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    uniforms.uFit.value = Math.min(1, camera.aspect * .97)
    uniforms.uSize.value = 36 * dpr * height / 800
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  let pointerX = 0, pointerY = 0
  let tiltX = 0, tiltY = 0
  function move(event: PointerEvent) {
    pointerX = event.clientX / window.innerWidth * 2 - 1
    pointerY = event.clientY / window.innerHeight * 2 - 1
  }
  window.addEventListener('pointermove', move, { passive: true })

  let currentTheme: LightingTheme | undefined
  return {
    draw(progress: number, seconds: number, theme: LightingTheme) {
      if (theme !== currentTheme) {
        // The unlit shader mixes display-space RGB, matching the miniature's byte colors.
        uniforms.uSky.value.set(theme.skyColor).convertLinearToSRGB()
        uniforms.uSun.value.set(theme.sunColor).convertLinearToSRGB()
        uniforms.uRay.value.set(theme.rayColor).convertLinearToSRGB()
        uniforms.uDust.value.set(theme.dustColor).convertLinearToSRGB()
        uniforms.uAmbient.value = theme.ambientIntensity
        currentTheme = theme
      }
      const word = MathUtils.clamp((progress - .05) / .4, 0, 1)
      const room = MathUtils.clamp((progress - .55) / .33, 0, 1)
      const turn = MathUtils.smoothstep(room, 0, 1)
      const fly = MathUtils.smoothstep(progress, .9, 1)
      tiltX += (pointerX - tiltX) * .05
      tiltY += (pointerY - tiltY) * .05
      uniforms.uWord.value = word
      uniforms.uRoom.value = room
      uniforms.uTime.value = seconds
      uniforms.uSweep.value = ((seconds * .9) % 2.4) * 5 - 6
      cloud.rotation.y = MathUtils.lerp(seconds * .04 * (1 - word), -.6, turn) + tiltX * .16
      cloud.rotation.x = .4 * turn + tiltY * .08
      camera.position.set(0, -fly * .35, MathUtils.lerp(9, 1.6 * uniforms.uFit.value, fly * fly))
      camera.lookAt(0, -fly * .3, 0)
      renderer.render(scene, camera)
      return MathUtils.smoothstep(fly, .55, 1)
    },
    dispose() {
      observer.disconnect()
      window.removeEventListener('pointermove', move)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
