# Tool registry contract

Every tool must satisfy `npm run validate` before the build runs. The validator is intentionally
strict: these failures are cheap to fix now and expensive to discover after launch.

## Required metadata

| Field | Rule |
| --- | --- |
| `id` | Unique, `<CATEGORY>-<NNN>` (e.g. `DEV-001`) |
| `slug` | Unique, kebab-case, becomes the URL segment |
| `category` | Must match an existing `categories[].id` |
| `icon` | Must exist in `src/components/icons.ts` |
| `name.zh` / `name.en` | Non-empty |
| `description.zh` / `description.en` | Non-empty |
| `seo.title.zh` / `.en` | Non-empty, unique across all tools, per locale |
| `seo.description.zh` / `.en` | Non-empty |
| `keywords` | At least one entry |
| `privacy.mode` | `local` or `external-api` |
| `privacy.description.zh` / `.en` | Non-empty, explains where data goes |
| `status` | `available`, `planned` or `disabled` |

## Status semantics

| Status | Meaning | Search | Sitemap | Route |
| --- | --- | --- | --- | --- |
| `available` | Implemented, tested, registered | indexed | included | renders the tool |
| `planned` | Not implemented | hidden | excluded | renders an "in development" panel |
| `disabled` | Temporarily withdrawn | hidden | excluded | renders an "in development" panel |

`planned` is not a placeholder for "almost done". It means there is **no** implementation, so the
loaders map must not contain an entry for it — the validator warns if one does.

## Validator checks

`scripts/validate-tools.mjs` fails the build when it finds:

- duplicate `id` or `slug`
- non-kebab-case `slug`
- missing `zh`/`en` name, description, SEO title or SEO description
- duplicate SEO titles (per locale) — duplicated titles waste crawl budget
- unknown `category`, invalid `status`, invalid privacy mode, empty `keywords`
- an `available` tool with no loader, or a loader pointing at a missing file
- a loader for an id that isn't in the catalog

It also asserts exactly 60 tools and 8 categories, so an accidental deletion can't slip through.

## Adding a tool

```bash
# 1. component
src/tools/<category>/MyTool.vue

# 2. register (src/data/tools.ts)
'DEV-013': () => import('@/tools/developer/MyTool.vue'),

# 3. metadata (src/data/catalog.json) — or scripts/gen-catalog.mjs if regenerating
{ "id": "DEV-013", "slug": "my-tool", ..., "status": "available" }

# 4. prove it
npm run validate && npm test
```

## Tool component contract

Every tool component:

- receives `locale: 'zh' | 'en'` as the only prop
- is fully self-contained (no props threaded from the page)
- uses `TerminalPanel` / `TextTool` for consistent chrome
- renders `<ToolHelp>` with usage text and ≥1 FAQ entry, bilingual
- reports failures through `.tb-error` rather than silently producing partial output
- never uploads user input unless `privacy.mode === 'external-api'`
