import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const proxyTarget = env.VITE_API_URL || 'http://localhost:5000'

  try {
    new URL(proxyTarget)
  } catch {
    throw new Error(
      `Invalid VITE_API_PROXY_TARGET: "${proxyTarget}". ` +
      'Use a complete URL such as http://localhost:5000 or https://api.example.com.',
    )
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
        '/health': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  }
})

// http://luminoid-ats.luminoidtech.com
