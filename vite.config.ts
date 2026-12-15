/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { execSync } from 'node:child_process'
import { VitePWA } from 'vite-plugin-pwa'

/** Short commit hash; '-dirty' when built from uncommitted changes. */
function gitSha(): string {
  try {
    const sha = execSync('git rev-parse --short HEAD').toString().trim()
    const dirty = execSync('git status --porcelain').toString().trim() !== ''
    return dirty ? `${sha}-dirty` : sha
  } catch {
    return 'unknown'
  }
}

/** Publishes version.json next to the app so a running copy can tell whether it's the latest. */
function versionFile(info: { sha: string; builtAt: string }): Plugin {
  return {
    name: 'wardrobe-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info) })
    },
  }
}

export default defineConfig(({ command }) => {
  const build = { sha: gitSha(), builtAt: new Date().toISOString() }
  return {
  base: './',
  define: {
    __APP_BUILD__: JSON.stringify({ ...build, dev: command === 'serve' }),
  },
  plugins: [
    react(),
    versionFile(build),
    VitePWA({
      // 'prompt': a new version waits until the user taps Reload, so nothing reloads mid-edit.
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Wardrobe',
        short_name: 'Wardrobe',
        description: 'Your clothes and outfits, stored on your phone.',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#f6f5f2',
        theme_color: '#f6f5f2',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // version.json is deliberately not precached: it must always come from the network.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
      },
    }),
  ],
  test: {
    environment: 'node',
    setupFiles: ['src/test/setupTz.ts', 'fake-indexeddb/auto'],
  },
  }
})
