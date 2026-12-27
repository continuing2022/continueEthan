import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { LightingTheme } from '../../config/roomZones'
import { makeMiniature, windowTarget } from './entryMiniature'

const smooth = MathUtils.smoothstep
const count = 18500
const stars = 1350
const orbit = 3600

function sampleWord(word: string) {
  const mask = document.createElement('canvas')
  mask.width = 1400
  mask.height = 340
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Text sampling unavailable')
  ctx.font = 'italic 600 244px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'center'
  ctx.fillText(word, 700, 254, 1330)
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data
  const samples: number[] = []
  let left = mask.width, right = 0, top = mask.height, bottom = 0
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      const i = y * mask.width + x
      if (pixels[i * 4 + 3] < 128) continue
      samples.push(i)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (!samples.length) throw new Error('Empty word mask')
  return () => {
    const i = samples[Math.floor(Math.random() * samples.length)]
    return [
      (i % mask.width - (left + right) / 2) / (right - left),
      ((top + bottom) / 2 - Math.floor(i / mask.width)) / (right - left),
    ]
  }
}

function makeDust(word: string, sampler: ReturnType<typeof makeMiniature>['sampler']) {
  const glyph = sampleWord(word)
  const total = count + stars + orbit
  const positions = new Float32Array(total * 3)
  const letters = new Float32Array(total * 2)
  const seeds = new Float32Array(total * 4)
  const point = new Vector3()
  for (let i = 0; i < total; i++) {
    if (i < count) {
      sampler.sample(point)
      point.toArray(positions, i * 3)
      letters.set(glyph(), i * 2)
    }
    const kind = i < count ? -2 : i < count + stars ? -1 : (i - count - stars) / orbit
    seeds.set([Math.random(), Math.random(), Math.random(), kind], i * 4)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('glyph', new BufferAttribute(letters, 2))
  geometry.setAttribute('seed', new BufferAttribute(seeds, 4))
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: {
      time: { value: 0 }, play: { value: 0 }, height: { value: 0 },
      scale: { value: new Vector2() }, size: { value: 1 }, sky: { value: new Color() },
    },
    vertexShader: `
      attribute vec4 seed;
      attribute vec2 glyph;
      uniform float time, play, size, height;
      uniform vec2 scale;
      uniform vec3 sky;
      varying vec4 tint;
      varying float flare;
      const float tau = 6.2831853;
      const vec3 gold = vec3(1.,.63,.27);
      const vec3 ivory = vec3(1.,.91,.7);
      vec2 rotate(vec2 v, float a) {
        return mat2(cos(a),sin(a),-sin(a),cos(a)) * v;
      }
      void main() {
        float a = seed.x, b = seed.y, c = seed.z;
        float pulse = .55 + .45 * sin(time * (2. + 3. * a) + b * 81.);
        flare = 0.;
        float diameter;
        if (seed.w == -1.) {
          // Distant stars, with occasional defocused sparks in front of the lens.
          vec2 p = vec2(a,b) * 2.22 - 1.11;
          p += vec2(sin(time * .45 + a * 24.),time * .64) * (.005 + .025 * c);
          p = mod(p + 1.11,2.22) - 1.11;
          gl_Position = vec4(p,.999,1.);
          flare = step(.975,c);
          diameter = 1. + 3.8 * c * c + flare * (7. + 12. * pulse);
          float alpha = (.18 + .72 * pulse) * (.35 + .65 * c);
          if (c > .994) { diameter = 30. + 36. * pulse; alpha *= .13; flare = 0.; }
          tint = vec4(mix(sky,ivory,b), alpha);
        } else if (seed.w >= 0.) {
          // One comet loops around the title, then falls into orbit around the model.
          float tail = seed.w;
          float angle = time * 2.6 - 2.5 - tail * tau;
          float form = smoothstep(2.05,3.32,play);
          float scatter = (b - .5) * (.001 + .067 * tail * tail) * step(.44,a);
          vec2 ring = vec2(.651,.238) * (1. + scatter) * vec2(cos(angle), sin(angle));
          vec4 titleOrbit = vec4(rotate(ring,.205) * scale,.6,1.);
          vec3 path = vec3(3.58 * cos(angle),.69 + .52 * cos(angle),-3.24 * sin(angle));
          vec4 orbit = projectionMatrix * modelViewMatrix * vec4(path * (1. + scatter),1.);
          gl_Position = mix(titleOrbit * orbit.w, orbit, form);
          float head = 1. - smoothstep(0.,.013,tail);
          flare = 1. - step(.0005,tail);
          diameter = 1.35 + c * c * 2. + head * 6. + flare * 39.;
          tint = vec4(mix(gold,ivory,c), (.07 + pow(1. - tail,4.) * .6 + head) * (.4 + .6 * pulse) + flare);
        } else {
          // A ribbon of light contracts into the word. Each point then flies to a
          // sampled surface, reaching the lower boards before the upper trim.
          float arrive = smoothstep(0.,.91,play - .35 * (glyph.x + .5) - .25 * b);
          float level = position.y + .16 * position.x + .1 * position.z;
          float form = smoothstep(0.,.95,play - 2. - .15 * level - .28 * c);
          float angle = tau * a + 2.35 * play + 1.3 * arrive;
          float radius = .58 + (b - .5) * (.13 + .52 * c) + .32 * pow(c,8.);
          vec2 ribbon = vec2(cos(angle),.43 * sin(angle)) * radius;
          ribbon.y += .082 * sin(3. * angle + b * 2. + play);
          ribbon = rotate(ribbon,.32);
          vec2 letter = glyph * (.955 + .025 * play) + vec2(0.,.034);
          vec2 p = mix(ribbon, letter, arrive);
          p = rotate(p, form * 2.9);
          p += vec2(cos(angle),sin(angle)) * form * (1. - form) * (.28 + .78 * b);
          vec4 dest = projectionMatrix * modelViewMatrix * vec4(position,1.);
          gl_Position = mix(vec4(p * scale,.2,1.) * dest.w, dest, form);
          float shine = exp(-18. * abs(glyph.x - (play - 1.66) * 1.23)) * arrive;
          float edge = 1. - smoothstep(.0,.4,abs(level - height));
          float fade = 1. - smoothstep(-.19,.39,height - level);
          float glint = step(.998,c) * pulse;
          flare = glint;
          diameter = 1.7 + 3. * c * c + .65 * arrive * (1. - form) + 2.1 * shine + 2. * edge + glint * 21.;
          vec3 color = mix(sky, gold, smoothstep(.13,.86,b));
          color = mix(color, mix(gold,ivory,a), arrive * (1. - form));
          tint = vec4(color + shine * .36, fade * (.27 + .44 * pulse + .2 * arrive + edge * .55));
        }
        tint.a *= 1. - smoothstep(4.55,5.2,play);
        gl_PointSize = max(1.25,diameter * size);
      }`,
    fragmentShader: `
      varying vec4 tint;
      varying float flare;
      void main() {
        vec2 p = abs(gl_PointCoord * 2. - 1.);
        float r = length(p);
        float glow = exp(-5. * r * r);
        float crossLight = exp(-35. * min(p.x,p.y)) * (1. - smoothstep(0.,1.,r));
        gl_FragColor = vec4(tint.rgb,tint.a * mix(glow, .23 * glow + crossLight * 2.,flare));
      }`,
  })
  const dust = new Points(geometry, material)
  dust.frustumCulled = false
  return dust
}

function makeWindow() {
  const pane = new Mesh(new PlaneGeometry(2.48, 1.62), new ShaderMaterial({
    transparent: true,
    uniforms: {
      sky: { value: new Color() }, daylight: { value: 0 }, height: { value: 0 }, open: { value: 0 },
    },
    vertexShader: `
      varying vec2 v;
      varying vec3 p;
      void main() {
        v = uv;
        p = position + modelMatrix[3].xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      varying vec3 p;
      uniform float height, daylight, open;
      uniform vec3 sky;
      void main() {
        if (height < p.y + .16 * p.x + .1 * p.z) discard;
        vec2 q = (v - vec2(.66,.7)) * vec2(1.53,1.);
        float r = length(q);
        vec3 horizon = mix(vec3(.79,.49,.63),vec3(1.,.86,.62),daylight);
        vec3 c = mix(horizon,sky,smoothstep(.16,.98,v.y));
        float star = step(.974, fract(sin(dot(floor(v * 34.),vec2(31.3,12.7))) * 915.));
        c += star * (1. - smoothstep(.0,.12,length(fract(v * 34.)-.5))) * (1.-daylight);
        c += vec3(1.,.77,.46) * (.6 * exp(-8. * r) + 1.-smoothstep(.092,.1,r));
        float hill = .31 + .052 * cos(12. * v.x) + .033 * sin(19. * v.x);
        if (v.y < hill) c = mix(vec3(.26,.28,.49),vec3(.35,.57,.58),daylight);
        // Pass through the disc of light. Its feathered edge uncovers the live room.
        float iris = smoothstep(-.17, .09, .47 * open - .17 - r);
        vec3 bloom = vec3(1.,.73,.46) * open * exp(-3. * r);
        gl_FragColor = vec4(c + bloom, 1. - iris);
      }`,
  }))
  pane.position.set(.62, 1.84, -1.84)
  return pane
}

export function createIntroParticles(canvas: HTMLCanvasElement, word: string) {
  const { mesh, sampler } = makeMiniature()
  const dust = makeDust(word, sampler)
  const pane = makeWindow()
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  scene.add(mesh, pane, dust)
  const camera = new PerspectiveCamera(34, 1, .025, 90)
  const target = new Vector3()
  const u = dust.material.uniforms
  const room = mesh.material.uniforms
  const glass = pane.material.uniforms
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const span = Math.min(width * .76, height * .99)
    u.scale.value.set(2 * span / width, 2 * span / height)
    u.size.value = dpr * Math.max(.46, Math.min(1.45, span / 680))
  }
  resize()
  // The miniature and window are hidden for the first 2.89 seconds. Compile
  // their materials with the dust instead of stalling when the model appears.
  void renderer.compileAsync(scene, camera).catch(() => {})
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  let pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0
  function move(event: PointerEvent) {
    pointerX = event.clientX / window.innerWidth * 2 - 1
    pointerY = event.clientY / window.innerHeight * 2 - 1
  }
  window.addEventListener('pointermove', move, { passive: true })

  const sky = new Color()
  const blue = new Color(.36, .68, 1)
  return {
    draw(play: number, time: number, theme: LightingTheme) {
      const daylight = theme.id === 'night' ? 0 : theme.id === 'morning' ? 1 : .72
      sky.set(theme.skyColor).convertLinearToSRGB()
      glass.sky.value.copy(sky)
      room.sky.value.set(sky.r, sky.g, sky.b)
      u.sky.value.copy(sky).lerp(blue, .52)
      room.daylight.value = glass.daylight.value = daylight
      u.time.value = time
      u.play.value = play
      u.height.value = room.height.value = glass.height.value = (play - 2.89) * 3.66 - .94
      const open = smooth(play, 5.2, 5.98)
      glass.open.value = open
      mesh.visible = pane.visible = play >= 2.89
      dust.visible = play < 5.2
      tiltX += (pointerX - tiltX) * .07
      tiltY += (pointerY - tiltY) * .07
      const align = smooth(play, 4.25, 5.46)
      const turn = smooth(play, 2.12, 4.86)
      const theta = (1.14 - .62 * turn + .135 * tiltX) * (1 - align)
      const pitch = (.54 - .115 * turn + .07 * tiltY) * (1 - align)
      const distance = Math.max(12.7, 12.1 / camera.aspect) - .92 * turn
      const push = smooth(play, 4.35, 6)
      // Interpolate magnification logarithmically, so portrait screens land in the same window.
      const radius = distance * Math.pow(.14 / distance, push * push)
      target.set(0, .97 + .044 * Math.sin(time * 2), 0).lerp(windowTarget, align)
      camera.position.setFromSphericalCoords(radius, Math.PI / 2 - pitch, theta).add(target)
      camera.lookAt(target)
      renderer.render(scene, camera)
      return open
    },
    dispose() {
      observer.disconnect()
      window.removeEventListener('pointermove', move)
      for (const obj of [mesh, dust, pane]) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
