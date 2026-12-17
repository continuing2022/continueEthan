import { defineConfig, loadEnv } from 'vite'
import { DEEPSEEK_DEV_PATH, deepSeekDevProxy } from './server/deepseekDevProxy'

const config = defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  optimizeDeps: { include: ['react', 'react-dom/client', 'react-router-dom', 'framer-motion', 'gsap', '@gsap/react'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/examples/')) return 'three-addons'
          if (id.includes('node_modules/three/build/three.core')) return 'three-core'
          if (id.includes('node_modules/three/')) return 'three-webgl'
          if (id.includes('node_modules/framer-motion')) return 'motion'
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react-vendor'
          return undefined
        },
      },
      onwarn(warning, warn) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && /"use client"/.test(warning.message)) return
        warn(warning)
      },
    },
  },
})

export default defineConfig(({ command, isPreview, mode }) => {
  if (command !== 'serve' || isPreview) return config

  const env = loadEnv(mode, process.cwd(), ['DEEPSEEK_API_KEY', 'VITE_COMPANION_API_URL'])
  const apiKey = env.DEEPSEEK_API_KEY?.trim()
  if (!apiKey || env.VITE_COMPANION_API_URL?.trim()) return config

  return {
    ...config,
    plugins: [deepSeekDevProxy(apiKey)],
    define: { 'import.meta.env.VITE_COMPANION_API_URL': JSON.stringify(DEEPSEEK_DEV_PATH) },
  }
})
