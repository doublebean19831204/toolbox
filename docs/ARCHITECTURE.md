# Architecture

## Layering

```
Presentation   views/ + components/ + layouts/     Vue SFCs, no algorithms
Application    data/ + stores/ + composables/      registry, state, routing glue
Tool           tools/<category>/*.vue              one component per tool
Core           core/*.ts                           pure, tested functions
Infrastructure services/ + browser APIs           network, storage, Web Crypto
```

Dependencies point downward only: a tool component may import from `core/`, `components/` and
`composables/`, but `core/` never imports Vue.

## Data flow

```
user input → component state → pure core function → rendered output → copy/download
```

No step touches the network for local tools. Network-backed tools go through `services/network.ts`,
which owns the provider URL, timeout and error shape, so the UI never fabricates data.

## The registry

`src/data/catalog.json` is the single metadata source:

```ts
interface ToolMeta {
  id: string              // DEV-001 — stable, used for favorites/history
  slug: string            // json-formatter — the URL segment
  category: string        // developer — must exist in categories[]
  icon: string            // name in components/icons.ts
  name / description / seo: Record<'zh' | 'en', string>
  keywords: string[]      // search-only; never rendered
  status: 'available' | 'planned' | 'disabled'
  privacy: { mode: 'local' | 'external-api', description: Record<locale, string> }
}
```

`src/data/tools.ts` attaches a loader to each id. A tool's component is imported only through
`tool.component()`, which caches the module so a tool is fetched at most once per session.

## Pre-rendering (SSG)

`vite-ssg` renders every route in `router/staticPaths.ts` to `dist/<locale>/…/index.html`.
Two details matter:

1. **`staticPaths.ts` imports catalog.json relatively.** `vite.config.ts` is evaluated by Node
   before Vite aliases exist, so an `@/` import there would fail.
2. **Tools are resolved in a router guard.** `router.beforeEach` awaits `tool.component()` for tool
   routes. Guards are awaited during SSG, so the emitted HTML contains the real tool markup instead
   of a loading placeholder. Tool pages are therefore fully crawlable, not just their headings.

`dirStyle: 'nested'` produces `foo/index.html` rather than `foo.html`, which keeps relative asset
URLs correct on GitHub Pages.

## State

| Store | Persisted | Purpose |
| --- | --- | --- |
| `settings` | `tb:theme`, `tb:locale`, `tb:history-limit` | theme mode, UI language, history cap |
| `favorites` | `tb:favorites` | tool ids, order = insertion |
| `recent` | `tb:recent` | `{ id, at }[]`, capped by `historyLimit` |

All three tolerate corrupt or unavailable `localStorage` (SSR, private mode, quota) by falling back
to defaults — a broken storage payload must never break the page.

## i18n and routing

Locale is a **path segment**, not a query parameter: `/zh/tools/base64/` and `/en/tools/base64/`
are distinct, independently indexable, independently pre-rendered pages with reciprocal `hreflang`.
`useLocale()` treats the route param as authoritative and mirrors it into the settings store so the
header toggle and the URL never disagree.

## Performance

- One chunk per tool (median ~6 kB gzipped); pdf-lib/exceljs are split into their own vendor chunks.
- Search is a substring scan over 58 local entries — no index to load, no worker needed.
- Heavy parsing is user-triggered (`:live="false"`) or debounced; the diff tool refuses inputs above
  4000 lines rather than freezing, and the regex tester aborts after 50 ms to prevent catastrophic
  backtracking from locking the tab.