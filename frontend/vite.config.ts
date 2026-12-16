import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Backend for the dev/preview proxy: the app calls /api and /live on its own origin,
// so it works from a phone on the LAN without CORS. Deployed builds use VITE_API_URL.
const backend = process.env.ORUN_BACKEND ?? 'http://localhost:8000'
const proxy = {
  '/api': backend,
  '/live': { target: backend, ws: true },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'ORUN — загруженность автобусов Бишкека',
        short_name: 'ORUN',
        description: 'Узнай, есть ли место в автобусе, до того как он подошёл к остановке.',
        lang: 'ru',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#3D8FE0',
        background_color: '#FFFFFF',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  server: {
    // Reachable from a phone on the same Wi-Fi.
    host: true,
    proxy,
  },
  preview: { proxy },
})
