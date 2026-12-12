import { pipeline } from 'node:stream/promises'
import type { Plugin } from 'vite'

export const DEEPSEEK_DEV_PATH = '/api/companion'
const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const MAX_BODY_BYTES = 256 * 1024

export function deepSeekDevProxy(apiKey: string): Plugin {
  return {
    name: 'deepseek-companion-dev-proxy',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.url !== DEEPSEEK_DEV_PATH) return next()

        const host = request.headers.host ?? ''
        const origin = request.headers.origin
        if (
          !LOOPBACK_ADDRESSES.has(request.socket.remoteAddress ?? '') ||
          !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) ||
          (origin && origin !== `http://${host}` && origin !== `https://${host}`)
        ) {
          response.writeHead(403).end()
          return
        }

        if (request.method !== 'POST') {
          response.writeHead(405, { Allow: 'POST' }).end()
          return
        }
        if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
          response.writeHead(415).end()
          return
        }

        const disconnect = new AbortController()
        response.once('close', () => disconnect.abort())

        let messages: unknown
        try {
          const chunks: Buffer[] = []
          let bytes = 0
          for await (const chunk of request.iterator({ destroyOnReturn: false })) {
            bytes += chunk.length
            if (bytes > MAX_BODY_BYTES) {
              request.resume()
              response.writeHead(413).end()
              return
            }
            chunks.push(chunk)
          }
          messages = JSON.parse(Buffer.concat(chunks).toString('utf8'))?.messages
        } catch {
          if (!response.destroyed) response.writeHead(400).end()
          return
        }
        if (!Array.isArray(messages) || messages.length === 0) {
          response.writeHead(400).end()
          return
        }

        try {
          const upstream = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: 'deepseek-flash',
              thinking: { type: 'disabled' },
              max_tokens: 512,
              stream: true,
              messages,
            }),
            signal: AbortSignal.any([disconnect.signal, AbortSignal.timeout(60_000)]),
          })
          if (!upstream.ok || !upstream.body) {
            response.writeHead(upstream.ok ? 502 : upstream.status).end()
            await upstream.body?.cancel()
            return
          }

          response.writeHead(upstream.status, {
            'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
            'Cache-Control': 'no-store',
          })
          await pipeline(upstream.body, response)
        } catch {
          if (!response.headersSent && !response.destroyed) response.writeHead(502).end()
        }
      })
    },
  }
}
