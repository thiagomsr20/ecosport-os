import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'EcoSport OS',
        short_name: 'EcoSport OS',
        display: 'standalone',
        background_color: '#080e18',
        theme_color: '#080e18',
        icons: [192, 512].map((n) => ({
          src: 'icon-' + n + '.png',
          type: 'image/png',
          sizes: n + 'x' + n,
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,css,js,woff2,png,svg,webp,txt}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/')) return 'three'
          if (id.includes('/react-dom/')) return 'react'
        },
      },
    },
  },
})
