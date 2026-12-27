import {
  ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, SRGBColorSpace, Texture, WebGLRenderer,
} from 'three'
import type { TimePeriod } from '../../config/roomZones'
import { buildRoomScene, ROOM_SIZE } from './buildRoomScene'
import type { WindowWind } from './sound'

function nextFrame(signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const frame = requestAnimationFrame(() => {
      signal.removeEventListener('abort', cancel)
      resolve()
    })
    function cancel() {
      cancelAnimationFrame(frame)
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancel, { once: true })
  })
}

// Yield between pieces, never halfway through an individual geometry operation.
async function runSlices<T>(steps: Generator<void, T>, signal: AbortSignal, budget: number): Promise<T> {
  while (true) {
    await nextFrame(signal)
    const until = performance.now() + budget
    do {
      const result = steps.next()
      if (result.done) return result.value
    } while (performance.now() < until)
  }
}

// Reading program state during the first draw can synchronously drain the
// preceding texture uploads. Give the GPU time to finish without blocking JS.
async function waitForUploads(gl: WebGL2RenderingContext, signal: AbortSignal) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  try {
    gl.flush()
    const deadline = performance.now() + 500
    while (performance.now() < deadline && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await nextFrame(signal)
    }
  } finally {
    gl.deleteSync(fence)
  }
}

export function createRoomRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
  if (!context) throw Error('WebGL2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  return renderer
}

export async function prepareRoom(
  renderer: WebGLRenderer, compact: boolean, reduced: boolean, period: TimePeriod,
  wake: () => void, wind: WindowWind, signal: AbortSignal,
) {
  const build = buildRoomScene(Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    compact ? 1024 : 2048, reduced, period, wake, wind, signal)
  const built = await runSlices(build, signal, 6)
  signal.throwIfAborted()

  // Compile for all entry paths, including a return from a section or a skipped intro.
  // The detached canvas uses the same color space and shader variants as the live view.
  const camera = new PerspectiveCamera(92, 1.25, 0.1, 30)
  camera.position.set(0, ROOM_SIZE.eyeY, 0)
  renderer.setSize(8, 8, false)
  const { scene } = built
  const compiling = renderer.compileAsync(scene, camera).catch(() => {
    // Some drivers reject parallel compilation. Drawing below also compiles on demand.
  })

  function* uploadTextures() {
    const textures = new Set<Texture>()
    scene.traverse(node => {
      if (!('material' in node) || !node.material) return
      for (const value of Object.values(node.material)) {
        if (value instanceof Texture && value.image?.width && value.version) textures.add(value)
      }
    })
    for (const texture of textures) {
      renderer.initTexture(texture)
      yield
    }
  }
  await Promise.all([compiling, runSlices(uploadTextures(), signal, 4)])

  signal.throwIfAborted()
  const gl = renderer.getContext()
  if (gl instanceof WebGL2RenderingContext) await waitForUploads(gl, signal)

  // Compilation alone doesn't upload vertex buffers or exercise the shadow pass.
  // Use a separate camera so no temporary view leaks to the HUD, media or storage.
  function* drawWalls() {
    for (let side = 0; side < 4; side++) {
      camera.rotation.y = side * Math.PI / 2
      renderer.render(scene, camera)
      yield
    }
  }
  await runSlices(drawWalls(), signal, 4)
  return built
}
