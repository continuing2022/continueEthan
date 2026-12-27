// Regenerate with Node 22.13+ after editing quiltGeometry.ts.
import { writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { quiltPanel } from '../src/components/PanoramaRoom/quiltGeometry.ts'

const chunks = []
for (const style of ['duvet', 'cuff']) {
  const { geometry, width, height } = quiltPanel(style)
  const { position, normal, uv } = geometry.attributes
  const indices = geometry.index.array
  if (!(indices instanceof Uint16Array) || indices.byteLength % 8) throw Error('Unexpected index layout')
  for (const data of [new Float64Array([width, height, position.count, indices.length]),
    position.array, normal.array, uv.array, indices]) {
    chunks.push(Buffer.from(data.buffer, data.byteOffset, data.byteLength))
  }
}
const target = new URL('../src/components/PanoramaRoom/quilt.bin', import.meta.url)
await writeFile(target, gzipSync(Buffer.concat(chunks), { level: 9 }))
