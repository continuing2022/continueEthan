import { sceneAsset, sceneConfig, type NormalizedPoint } from '../../config/scene'
import type { CoverRect } from './geometry'

export interface BackgroundFrameState {
  viewportWidth: number
  viewportHeight: number
  cover: CoverRect
  compact: boolean
  camX: number
  camY: number
  camZoom: number
  parallaxX: number
  parallaxY: number
  openMix: number
  focusMix: number
  focusTarget: NormalizedPoint
}

export interface RoomBackgroundController {
  render(state: BackgroundFrameState): void
  rugDepth(): number
  isWebGL(): boolean
  dispose(): void
}

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uRoom;
uniform sampler2D uDepth;
uniform vec2 uViewport;
uniform vec4 uCoverRect;
uniform vec2 uCamPan;
uniform float uCamZoom;
uniform vec2 uParallax;
uniform float uFocalDepth;
uniform vec2 uDepthTexel;
uniform float uOpenMix;
uniform float uFocusMix;
uniform vec2 uFocusTarget;

varying vec2 vUv;

vec4 sampleRoom(vec2 topLeftUv) {
  vec2 c = clamp(topLeftUv, vec2(0.001), vec2(0.999));
  return texture2D(uRoom, vec2(c.x, 1.0 - c.y));
}

float sampleDepthRaw(vec2 topLeftUv) {
  vec2 c = clamp(topLeftUv, vec2(0.001), vec2(0.999));
  return texture2D(uDepth, vec2(c.x, 1.0 - c.y)).r;
}

float sampleDepthSmooth(vec2 uv) {
  vec2 r = uDepthTexel * 2.5;
  float c = sampleDepthRaw(uv);
  float l = sampleDepthRaw(uv - vec2(r.x, 0.0));
  float rt = sampleDepthRaw(uv + vec2(r.x, 0.0));
  float u = sampleDepthRaw(uv - vec2(0.0, r.y));
  float d = sampleDepthRaw(uv + vec2(0.0, r.y));
  return c * 0.4 + (l + rt + u + d) * 0.15;
}

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 screenPx = screenUv * uViewport;
  vec2 baseUv = (screenPx - uCoverRect.xy) / uCoverRect.zw;
  vec2 camUv = vec2(0.5) + (baseUv - vec2(0.5)) / uCamZoom + uCamPan;

  float d0 = sampleDepthSmooth(camUv);
  vec2 tentativeUv = camUv + uParallax * (d0 - uFocalDepth);
  float d1 = sampleDepthSmooth(tentativeUv);
  float depth = mix(d0, d1, 0.45);
  vec2 displacedUv = camUv + uParallax * (depth - uFocalDepth);

  vec3 color = sampleRoom(displacedUv).rgb;

  if (uFocusMix > 0.005) {
    vec2 delta = (camUv - uFocusTarget) * vec2(1.0, 0.5);
    float distMask = smoothstep(0.10, 0.48, length(delta));
    float pxRadius = 1.5 * uFocusMix * distMask;
    if (pxRadius > 0.04) {
      vec2 uvStep = vec2(pxRadius) / (uCoverRect.zw * uCamZoom);
      vec2 dir = normalize(camUv - uFocusTarget + vec2(0.0001, 0.0001));
      vec2 ortho = vec2(-dir.y, dir.x) * 0.6;
      vec3 acc = color * 0.28;
      acc += sampleRoom(displacedUv + dir * uvStep * 0.55).rgb * 0.20;
      acc += sampleRoom(displacedUv - dir * uvStep * 0.55).rgb * 0.20;
      acc += sampleRoom(displacedUv + dir * uvStep + ortho * uvStep * 0.5).rgb * 0.16;
      acc += sampleRoom(displacedUv - dir * uvStep - ortho * uvStep * 0.5).rgb * 0.16;
      color = acc;
    }
  }

  if (uOpenMix > 0.001) {
    float vignette = smoothstep(0.28, 0.92, length((screenUv - vec2(0.5)) * vec2(1.15, 1.25)));
    float shade = (1.0 - 0.12 * uOpenMix) * (1.0 - 0.16 * vignette * uOpenMix);
    color *= shade;
  }

  gl_FragColor = vec4(color, 1.0);
}
`

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(src))
    img.src = src
  })
}

function sampleImageDepth(img: HTMLImageElement, anchor: NormalizedPoint): number {
  try {
    const c = document.createElement('canvas')
    c.width = Math.min(img.naturalWidth, 512)
    c.height = Math.max(1, Math.round(c.width * img.naturalHeight / img.naturalWidth))
    const ctx = c.getContext('2d')
    if (!ctx) return sceneConfig.focalDepth
    ctx.drawImage(img, 0, 0, c.width, c.height)
    const x = Math.max(0, Math.min(c.width - 1, Math.round(anchor.x * (c.width - 1))))
    const y = Math.max(0, Math.min(c.height - 1, Math.round(anchor.y * (c.height - 1))))
    return ctx.getImageData(x, y, 1, 1).data[0] / 255
  } catch {
    return sceneConfig.focalDepth
  }
}

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false
  if ((window as unknown as { __DISABLE_WEBGL__?: boolean }).__DISABLE_WEBGL__) return false
  try {
    const probe = document.createElement('canvas')
    const gl = probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl')
    return !!gl
  } catch {
    return false
  }
}

export function createRoomBackground(
  container: HTMLElement,
  reduced: boolean,
  onReady: () => void,
): RoomBackgroundController {
  const canvas = container.querySelector<HTMLCanvasElement>('.scene-bg__canvas')!
  const fallbackImg = container.querySelector<HTMLImageElement>('.scene-bg__static')!
  const fallbackShade = container.querySelector<HTMLElement>('.scene-bg__shade')!

  let disposed = false
  let webglReady = false
  let sampledRugDepth: number = sceneConfig.focalDepth
  let lastState: BackgroundFrameState | null = null
  let renderCount = 0
  let cleanupWebGL: (() => void) | null = null
  let drawWebGL: ((state: BackgroundFrameState) => void) | null = null

  function chooseRoomSrc() {
    const isPortrait = window.innerHeight > window.innerWidth
    if (isPortrait && sceneConfig.assets.useOptionalPortrait) {
      return sceneAsset(sceneConfig.assets.portrait)
    }
    return sceneAsset(sceneConfig.assets.room)
  }

  function applyStaticState(state: BackgroundFrameState) {
    const shade = state.openMix
    fallbackShade.style.opacity = String(shade)
  }

  async function initStaticFallback(roomImg?: HTMLImageElement) {
    container.dataset.mode = 'static'
    try {
      const img = roomImg ?? await loadImage(chooseRoomSrc()).catch(async () => {
        const mainSrc = sceneAsset(sceneConfig.assets.room)
        return loadImage(mainSrc)
      })
      if (disposed) return
      fallbackImg.src = img.src
      fallbackImg.dataset.loaded = 'true'
      container.dataset.loaded = 'true'
      if (lastState) applyStaticState(lastState)
      onReady()
    } catch {
      if (disposed) return
      console.warn('[scene] 房间背景素材缺失 (public/scene/room.webp)，已使用纯色渐变占位。')
      container.dataset.missing = 'true'
      onReady()
    }
  }

  async function init() {
    if (reduced || !canUseWebGL()) {
      await initStaticFallback()
      return
    }

    const roomPromise = loadImage(chooseRoomSrc()).catch(async () => {
      if (sceneConfig.assets.useOptionalPortrait) {
        return loadImage(sceneAsset(sceneConfig.assets.room))
      }
      throw new Error('room.webp missing')
    })

    const depthPromise = loadImage(sceneAsset(sceneConfig.assets.depth)).catch(() => {
      console.warn('[scene] 深度图素材缺失 (public/scene/room_depth.png)，已降级为平面背景。')
      return null
    })

    let roomImg: HTMLImageElement
    try {
      roomImg = await roomPromise
    } catch {
      if (disposed) return
      console.warn('[scene] 房间背景素材缺失 (public/scene/room.webp)，已使用纯色渐变占位。')
      container.dataset.mode = 'fallback-gradient'
      container.dataset.missing = 'true'
      onReady()
      return
    }

    if (disposed) return

    try {
      const [THREE, depthImg] = await Promise.all([import('./threeCore'), depthPromise])
      if (disposed) return

      if (depthImg) {
        sampledRugDepth = sampleImageDepth(depthImg, sceneConfig.charAnchor)
      }

      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      })
      renderer.autoClear = false

      const roomTex = new THREE.Texture(roomImg)
      roomTex.colorSpace = THREE.NoColorSpace
      roomTex.minFilter = THREE.LinearFilter
      roomTex.magFilter = THREE.LinearFilter
      roomTex.generateMipmaps = false
      roomTex.wrapS = THREE.ClampToEdgeWrapping
      roomTex.wrapT = THREE.ClampToEdgeWrapping
      roomTex.needsUpdate = true

      let depthTex: import('three').Texture
      let depthW = 1
      let depthH = 1
      if (depthImg) {
        depthW = depthImg.naturalWidth
        depthH = depthImg.naturalHeight
        depthTex = new THREE.Texture(depthImg)
        depthTex.colorSpace = THREE.NoColorSpace
        depthTex.minFilter = THREE.LinearFilter
        depthTex.magFilter = THREE.LinearFilter
        depthTex.generateMipmaps = false
        depthTex.wrapS = THREE.ClampToEdgeWrapping
        depthTex.wrapT = THREE.ClampToEdgeWrapping
        depthTex.needsUpdate = true
      } else {
        const neutral = Math.round(sampledRugDepth * 255)
        const dataTex = new THREE.DataTexture(new Uint8Array([neutral, neutral, neutral, 255]), 1, 1)
        dataTex.colorSpace = THREE.NoColorSpace
        dataTex.needsUpdate = true
        depthTex = dataTex
      }

      const uniforms = {
        uRoom: { value: roomTex },
        uDepth: { value: depthTex },
        uViewport: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uCoverRect: { value: new THREE.Vector4(0, 0, window.innerWidth, window.innerHeight) },
        uCamPan: { value: new THREE.Vector2(0, 0) },
        uCamZoom: { value: 1 },
        uParallax: { value: new THREE.Vector2(0, 0) },
        uFocalDepth: { value: sampledRugDepth },
        uDepthTexel: { value: new THREE.Vector2(1 / depthW, 1 / depthH) },
        uOpenMix: { value: 0 },
        uFocusMix: { value: 0 },
        uFocusTarget: { value: new THREE.Vector2(0.5, 0.5) },
      }

      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      })

      const geometry = new THREE.PlaneGeometry(2, 2)
      const mesh = new THREE.Mesh(geometry, material)
      const scene = new THREE.Scene()
      scene.add(mesh)
      const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

      let prevW = 0
      let prevH = 0
      let prevDpr = 0

      drawWebGL = (state: BackgroundFrameState) => {
        const maxDpr = state.compact ? 1.5 : 2
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
        if (state.viewportWidth !== prevW || state.viewportHeight !== prevH || dpr !== prevDpr) {
          prevW = state.viewportWidth
          prevH = state.viewportHeight
          prevDpr = dpr
          renderer.setPixelRatio(dpr)
          renderer.setSize(state.viewportWidth, state.viewportHeight, false)
        }
        uniforms.uViewport.value.set(state.viewportWidth, state.viewportHeight)
        uniforms.uCoverRect.value.set(state.cover.x, state.cover.y, state.cover.width, state.cover.height)
        uniforms.uCamPan.value.set(state.camX, state.camY)
        uniforms.uCamZoom.value = state.camZoom
        uniforms.uParallax.value.set(state.parallaxX, state.parallaxY)
        uniforms.uFocalDepth.value = sampledRugDepth
        uniforms.uOpenMix.value = state.openMix
        uniforms.uFocusMix.value = state.focusMix
        uniforms.uFocusTarget.value.set(state.focusTarget.x, state.focusTarget.y)

        renderer.render(scene, orthoCamera)
        renderCount += 1
        canvas.dataset.renders = String(renderCount)
      }

      cleanupWebGL = () => {
        geometry.dispose()
        material.dispose()
        roomTex.dispose()
        depthTex.dispose()
        renderer.dispose()
      }

      webglReady = true
      container.dataset.mode = 'webgl'
      if (lastState) drawWebGL(lastState)
      canvas.dataset.ready = 'true'
      container.dataset.loaded = 'true'
      onReady()
    } catch (err) {
      if (disposed) return
      console.warn('[scene] WebGL 初始化失败，已降级为静态背景图。', err)
      await initStaticFallback(roomImg)
    }
  }

  void init()

  return {
    render(state: BackgroundFrameState) {
      lastState = state
      if (webglReady && drawWebGL) {
        drawWebGL(state)
      } else {
        applyStaticState(state)
      }
    },
    rugDepth: () => sampledRugDepth,
    isWebGL: () => webglReady,
    dispose() {
      disposed = true
      cleanupWebGL?.()
      cleanupWebGL = null
      drawWebGL = null
    },
  }
}
