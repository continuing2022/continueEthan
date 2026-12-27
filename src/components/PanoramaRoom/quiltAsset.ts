import { BufferAttribute, BufferGeometry } from 'three'
import type { quiltPanel } from './quiltGeometry'
import url from './quilt.bin?url'

export type BakedQuilt = Record<'duvet' | 'cuff', ReturnType<typeof quiltPanel>>

// The two panels share a lossless, gzip-compressed buffer. Start in parallel
// with the first furniture pieces. A slow fetch must never hold up the room.
export async function loadQuilt(signal: AbortSignal): Promise<BakedQuilt | undefined> {
  if (typeof DecompressionStream === 'undefined') return
  try {
    const response = await fetch(url, { signal, priority: 'low' })
    if (!response.ok || !response.body) return
    const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if (signal.aborted) return
    let offset = 0
    function panel() {
      const [width, height, vertices, indices] = new Float64Array(data, offset, 4)
      offset += 32
      const geometry = new BufferGeometry()
      for (const name of ['position', 'normal', 'uv']) {
        const size = name === 'uv' ? 2 : 3
        const array = new Float32Array(data, offset, vertices * size)
        geometry.setAttribute(name, new BufferAttribute(array, size))
        offset += array.byteLength
      }
      const index = new Uint16Array(data, offset, indices)
      geometry.setIndex(new BufferAttribute(index, 1))
      offset += index.byteLength
      return { geometry, width, height }
    }
    const quilt = { duvet: panel(), cuff: panel() }
    return offset === data.byteLength ? quilt : undefined
  } catch {
    // Cancellation, older browsers and failed asset loads use procedural geometry.
    return
  }
}
