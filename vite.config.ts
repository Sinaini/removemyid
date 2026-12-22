import { copyFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Keeps an empty copy of the page as app.html. scripts/prerender.mjs fills
 * index.html with the home page's content, so the service worker needs a neutral
 * shell to open the other pages with. Runs before the worker's file list is made.
 */
const appShell = (): Plugin => ({
  name: 'app-shell',
  apply: (_, { isSsrBuild }) => !isSsrBuild,
  writeBundle: ({ dir }) => copyFile(`${dir}/index.html`, `${dir}/app.html`),
})

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  // The server build only exists to pre-render pages and is deleted afterwards.
  build: isSsrBuild ? { outDir: 'dist-ssr', copyPublicDir: false } : {},
  plugins: [
    react(),
    tailwindcss(),
    appShell(),
    !isSsrBuild && VitePWA({
      // A manifest already exists at public/favicon/site.webmanifest and is
      // linked from index.html — this plugin is only here for the service
      // worker (offline caching), not to generate/replace that manifest.
      manifest: false,
      registerType: 'autoUpdate',
      workbox: {
        // Precache the app shell (JS/CSS/HTML/fonts) so the app itself loads
        // offline. The pdf.js worker and OCR assets are deliberately left out
        // of the precache — they're tens of MB combined and most visitors
        // never touch OCR — and instead runtime-cached below: the first
        // online use of PDF/image redaction caches them, and every use after
        // that (online or offline) is served from cache.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // These are matched by the .js glob above but are multi-MB OCR
        // assets meant to be runtime-cached (see runtimeCaching), not
        // force-downloaded as part of the app shell precache.
        globIgnores: [
          'tesseract/**', 'tessdata/**', 'index.html',
          // Large pictures the app itself never shows.
          'logo.png', 'logo-nobg.png', 'og*.png', 'favicon/android-chrome-*.png',
        ],
        navigateFallback: 'app.html',
        // Real files, not pages of the app.
        navigateFallbackDenylist: [/\.(xml|txt)$/],
        runtimeCaching: [
          {
            // pdf.js's worker script — needed for every PDF redaction.
            urlPattern: /\/assets\/pdf\.worker/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pdf-worker',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Tesseract.js worker + WASM OCR core.
            urlPattern: /\/tesseract\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tesseract-core',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Per-language OCR trained-data packs, fetched lazily per language.
            urlPattern: /\/tessdata\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tessdata',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
}))
