import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg}'], globIgnores: ['**/og-image.png'] }, // the share card is for link previews, not offline play
      manifest: {
        name: "WE PLAYNIN' SPADES",
        short_name: "Playnin' Spades",
        display: 'standalone', // start_url and scope default to Vite's base, so a sub-path deploy works
        theme_color: '#050507',
        background_color: '#050507',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.js'],
  },
});
