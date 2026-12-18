# Deployment

## GitHub Pages

The workflow at `.github/workflows/deploy.yml` builds and publishes `dist/`.

### Project site (`https://<user>.github.io/<repo>/`)

Nothing to configure — the workflow derives the base path from the repository name:

```yaml
VITE_BASE: /${{ github.event.repository.name }}/
SITE_URL: https://${{ github.repository_owner }}.github.io/${{ github.event.repository.name }}
```

Set **Settings → Pages → Source** to *GitHub Actions*.

### User/organisation site (`https://<user>.github.io/`)

Override both values in the workflow env block:

```yaml
VITE_BASE: /
SITE_URL: https://<user>.github.io
```

### Custom domain

```yaml
VITE_BASE: /
SITE_URL: https://tools.example.com
```

Add `public/CNAME` containing the domain. `vite` copies `public/` into `dist/` automatically.

## What the build produces

```
dist/
├── index.html            fallback shell
├── 404.html              GitHub Pages 404 → redirects into the right locale
├── robots.txt
├── sitemap.xml           142 URLs (available tools only, both locales)
├── favicon.svg
├── zh/…                  one directory per route
└── en/…
```

`dirStyle: 'nested'` means routes become `foo/index.html`, so no server rewrite is needed — Pages
serves the file directly.

## Base path gotchas

Everything that touches URLs reads `import.meta.env.BASE_URL` (router) or `VITE_BASE` (build):

- `<link rel="icon" href="/favicon.svg">` is rewritten by Vite at build time.
- Assets inside `src/` are imported, so their URLs are base-aware automatically.
- **Canonical/hreflang/sitemap URLs must use `SITE_URL`** — they are absolute by definition and are
  not rewritten by Vite.

If deep links 404 on Pages while the home page works, the base path is wrong; verify
`VITE_BASE` matches the deployed sub-path exactly (trailing slash included).

## Verification after deploy

```bash
curl -sI https://<site>/zh/ | head -1                     # 200
curl -s  https://<site>/zh/tools/json-formatter/ | grep -c 'textarea'   # > 0
curl -s  https://<site>/sitemap.xml | grep -c '<loc>'     # 142
curl -sI https://<site>/robots.txt | head -1              # 200
```

Then confirm the tool page HTML contains Chinese copy (proves SSG, not just the SPA shell):

```bash
curl -s https://<site>/zh/tools/json-formatter/ | grep -o 'JSON 格式化' | head -1
```
