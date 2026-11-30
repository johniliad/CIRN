import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const basePath = process.env.CIRN_BASE_PATH || './';

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/favicon-32.png', 'icons/favicon-150.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'splash.html'],
      manifest: {
        id: 'cirn',
        name: 'Cyber Incident Response Navigator',
        short_name: 'CIRN',
        description: 'Client-first cyber incident response navigation for real incidents.',
        start_url: './#/start',
        scope: './',
        display: 'standalone',
        background_color: '#f3f7f8',
        theme_color: '#075e65',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json}', 'icons/*.png', 'og-image.jpg'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/api\//],
        runtimeCaching: [],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  test: {
    exclude: ['tests/e2e/**', 'node_modules/**']
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 0
  }
});
