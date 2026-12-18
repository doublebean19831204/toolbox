import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages project sites are served from /<repo>/ — set VITE_BASE='/repo/'.
const base = process.env.VITE_BASE ?? '/'

// Output directory, overridable so the Pages sub-path audit can build into an
// isolated folder without disturbing the root-path dist/ used by other tests.
const outDir = process.env.SSG_OUT_DIR ?? 'dist'

// The route list is derived from the catalog here rather than imported from
// src/, because vite.config.ts is evaluated in a context where TS/JSON import
// attributes are not guaranteed. Keeping it dependency-free avoids warnings and
// keeps `vite preview` and Playwright's webServer reliable.
const catalog = JSON.parse(readFileSync(new URL('./src/data/catalog.json', import.meta.url), 'utf8'))
const locales = ['zh', 'en']
const staticPages = ['', 'tools', 'favorites', 'recent', 'about', 'privacy', 'terms', 'settings']

function staticPaths() {
  const paths = []
  for (const locale of locales) {
    for (const page of staticPages) paths.push(`/${locale}/${page ? `${page}/` : ''}`)
    for (const category of catalog.categories) paths.push(`/${locale}/tools/${category.id}/`)
    for (const tool of catalog.tools) paths.push(`/${locale}/tools/${tool.slug}/`)
  }
  return paths
}

export default defineConfig({
  base,
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
      outDir,
    rollupOptions: {
      output: {
          /**
           * Heavy libraries that only a few tools need must not land in the chunk
           * the home page loads. Before this split, `yaml` + `qrcode` + every
           * Lucide icon sat in a single 379 kB `vendor` chunk that every visitor
           * downloaded (measured 128 kB gzip on the home page).
           */
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('pdf-lib') || id.includes('pdfjs-dist')) return 'vendor-pdf'
          if (id.includes('exceljs')) return 'vendor-xlsx'
            // Only used by DEV-003 and GEN-005 respectively.
            if (id.includes('/yaml/')) return 'vendor-yaml'
            if (id.includes('/qrcode/')) return 'vendor-qrcode'
            // Icon set: kept separate so a tool that adds an icon doesn't
            // invalidate the framework chunk's cache entry.
            if (id.includes('/@lucide/')) return 'vendor-icons'
          return 'vendor'
        },
      },
    },
  },
  ssgOptions: {
    // Pre-render every tool, category and legal page in both languages.
    includedRoutes: () => staticPaths(),
    dirStyle: 'nested',
    formatting: 'minify',
  },
})