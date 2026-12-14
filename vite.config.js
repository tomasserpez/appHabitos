import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// La ruta base se define con la variable de entorno VITE_BASE
// (GitHub Pages sirve el sitio bajo /<nombre-del-repo>/).
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'appHabitos',
        short_name: 'Hábitos',
        description: 'Registro de hábitos con gamificación',
        display: 'standalone',
        start_url: base,
        scope: base,
        theme_color: '#1e1b2e',
        background_color: '#1e1b2e',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.js', 'tests/**/*.spec.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,vue}'],
      exclude: ['src/main.js', '**/*.spec.js'],
      reporter: ['text', 'html'],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 }
    }
  }
})
