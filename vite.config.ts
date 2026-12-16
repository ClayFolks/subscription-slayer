/* Copyright (c) 2026 Farbod Yekta */
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const isTest = process.env.VITEST === 'true'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    ...(isTest
      ? []
      : VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'auto',
          includeAssets: ['favicon.svg', 'sample-transactions.csv', 'icons/icon-192.png', 'icons/icon-512.png'],
          manifest: {
            name: 'Subscription Slayer',
            short_name: 'Slayer',
            description:
              'Find forgotten subscriptions and track savings from cancelling them. Made by Farbod Yekta. Built with AI assistance.',
            theme_color: '#12100e',
            background_color: '#12100e',
            display: 'standalone',
            start_url: './',
            scope: './',
            lang: 'en',
            icons: [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,ico,csv,woff2,webmanifest}'],
            navigateFallback: 'index.html',
            navigateFallbackDenylist: [/^\/sample-transactions\.csv$/],
          },
        })),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
