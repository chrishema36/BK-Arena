import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['assets/brand/bk-arena-mark.png', 'assets/brand/bk-arena-logo-white.png'],
      manifest: {
        name: 'BK Arena Kigali — Smart Ticketing & 3D Experience',
        short_name: 'BK Arena',
        description: "Africa's Events Hub — Immersive 3D Venue & Ticketing Platform",
        theme_color: '#071426',
        background_color: '#071426',
        display: 'standalone',
        icons: [
          {
            src: '/assets/brand/bk-arena-mark.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/assets/brand/bk-arena-mark.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
        // Clear old runtime cache on every new deploy
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4010',
        changeOrigin: true,
      },
    },
  },
});
