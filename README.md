# ToolBox

**TOOLS WITHOUT LIMITS.** — Cyberpunk hacker-style online tools that run entirely in your browser.

ToolBox is a static, local-first tool platform: 60 tools across 8 categories, bilingual (zh/en),
pre-rendered with SSG for real per-page SEO, and deployed to GitHub Pages.

- **Local first** — text, images, PDFs, spreadsheets and crypto keys never leave the browser.
- **No accounts, no tracking** — favorites and history live in `localStorage` only.
- **Honest about limits** — network tools state their provider, and CORS-limited results say so
  instead of inventing data.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # validate → typecheck → SSG build → sitemap/robots/404
npm run preview      # serve dist/ on :4173
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Full pipeline: registry validation, typecheck, SSG, SEO assets |
| `npm run validate` | Tool-registry integrity checks (`scripts/validate-tools.mjs`) |
| `npm run typecheck` | `vue-tsc` over src, tests and config |
| `npm test` | Vitest unit + component tests |
| `npm run test:e2e` | Playwright against the built `dist/` |
| `npm run preview` | Serve the production build |

## Architecture

```
src/
├── components/     # shared UI (header, cards, panel, dropzone, search…)
├── composables/    # clipboard/download, debounce, locale routing
├── core/           # pure logic: text, format, encoding, crypto, calc, csv, pdf, exif…
├── data/           # catalog.json (metadata) + tools.ts (loader registry)
├── i18n/           # zh-CN / en-US messages
├── layouts/        # DefaultLayout (header + footer + grid background)
├── router/         # routes, staticPaths (shared with the SSG config)
├── services/       # network tools (explicit providers, timeouts, honest errors)
├── stores/         # Pinia: settings, favorites, recent
├── styles/         # tokens.css, global.css, terminal.css
├── tools/          # one component per tool, grouped by category
└── views/          # home, tools, category, tool, favorites, recent, legal, 404
```

Four rules keep this maintainable:

1. **Metadata has one source.** `src/data/catalog.json` drives routes, sitemap, search, cards and
   SEO. `scripts/validate-tools.mjs` fails the build on duplicate IDs/slugs, missing translations,
   non-kebab-case slugs, unknown categories, or an `available` tool without a registered component.
2. **Logic never lives in components.** Every algorithm is a pure function in `src/core/*` with
   unit tests; components only bind state to those functions.
3. **Tools are code-split.** Each tool is a lazy import; a router guard resolves the chunk before
   render so pre-rendered HTML already contains the real tool markup (no loading flicker in the
   static output).
4. **Nothing pretends to work.** Planned tools have no implementation and render an explicit
   "in development" panel; network failures surface as errors.

## Adding a tool

1. Add the component under `src/tools/<category>/`.
2. Register it in the loader map in [src/data/tools.ts](src/data/tools.ts).
3. Add its metadata to `src/data/catalog.json` (or regenerate with `scripts/gen-catalog.mjs`) with
   `status: "available"`, both locales, keywords, privacy mode and SEO strings.
4. `npm run validate && npm test` — the validator proves the wiring, tests prove the logic.
5. Rebuild; the route, sitemap entry and search hit appear automatically.

## Deployment

`.github/workflows/deploy.yml` builds with the repository base path and publishes `dist/` to Pages.
Set `SITE_URL` (and `VITE_BASE` for user/organisation sites) so canonical URLs and `sitemap.xml`
match the real origin.

## Docs

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — layering, data flow, SSG specifics
- [TOOL-REGISTRY.md](docs/TOOL-REGISTRY.md) — metadata contract and validator rules
- [SEO.md](docs/SEO.md) — per-page head, hreflang, structured data, sitemap
- [SECURITY.md](docs/SECURITY.md) — threat model, CSP notes, crypto usage
- [DEVELOPMENT.md](docs/DEVELOPMENT.md) — conventions, testing strategy
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) — Pages setup and base-path handling

## Status

58 of 60 tools are implemented and tested. `Whois 查询` and `SSL 证书查询` are intentionally
`planned`: reliable implementations need a server-side proxy, and shipping a fake result would be
worse than shipping nothing.