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
      includeAssets: ['icons/icon.svg', 'splash.html'],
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
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json}'],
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
