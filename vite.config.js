import { defineConfig } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'

export default defineConfig({
  envDir: process.env.VITE_API_URL ? false : undefined,
  envPrefix: 'VITE_API_URL',
  plugins: [
    react(),
    {
      name: 'validate-api-url',
      configResolved({ env, command }) {
        const value = env.VITE_API_URL?.trim().replace(/\/+$/, '')
        if (!value || !URL.canParse(value)) throw new Error('Configura VITE_API_URL con la URL completa de la API')
        const url = new URL(value)
        const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        if (command === 'build' && (local || /(?:^|\.)(?:localhost|vercel\.app)\.?$/.test(url.hostname) ||
            url.hostname.startsWith('127.') || url.pathname !== '/api/v1')) {
          throw new Error('La compilación requiere una API pública sin localhost ni Vercel, con ruta /api/v1')
        }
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
