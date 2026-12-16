import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  envDir: process.env.VITE_API_URL ? false : undefined,
  envPrefix: 'VITE_API_URL',
  plugins: [
    react(),
    {
      name: 'validate-api-url',
      configResolved({ env }) {
        const value = env.VITE_API_URL?.trim().replace(/\/+$/, '')
        if (!value || !URL.canParse(value)) throw new Error('Configura VITE_API_URL con la URL completa de la API')
        const url = new URL(value)
        const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        if (url.username || url.password || url.search || url.hash || !url.pathname.endsWith('/api/v1') ||
            !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) {
          throw new Error('VITE_API_URL debe finalizar en /api/v1 y usar HTTPS fuera de localhost, sin credenciales')
        }
      },
    },
  ],
  server: {
    open: true, port: 5173,
    watch: { usePolling: true }
  }
})
