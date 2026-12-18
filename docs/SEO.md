# SEO implementation

## URL scheme

```
/                          → redirects to /zh/ or /en/ by browser language
/{zh|en}/                  home
/{zh|en}/tools/            all tools
/{zh|en}/tools/{category}/ category page
/{zh|en}/tools/{slug}/     tool page
/{zh|en}/about|privacy|terms/
```

Locale is a **path prefix**, so each language has stable, independent, indexable URLs. Every page
emits reciprocal `hreflang` links; `x-default` is intentionally omitted because both locales are
first-class and the root URL redirects.

## Per-page head

Tool pages are generated from `catalog.json`, so titles/descriptions can never drift from the UI:

```ts
useHead(() => ({
  title: tool.seo.title[locale],
  meta: [
    { name: 'description', content: tool.seo.description[locale] },
    { property: 'og:title', content: tool.seo.title[locale] },
    { property: 'og:description', content: tool.seo.description[locale] },
    { property: 'og:type', content: 'website' },
  ],
  link: [
    { rel: 'canonical', href: `${SITE}/${locale}/tools/${slug}/` },
    { rel: 'alternate', hreflang: 'zh-CN', href: `${SITE}/zh/tools/${slug}/` },
    { rel: 'alternate', hreflang: 'en', href: `${SITE}/en/tools/${slug}/` },
  ],
  script: [{ type: 'application/ld+json', innerHTML: breadcrumbJsonLd }],
}))
```

Because `vite-ssg` renders each route, these tags exist in the **static HTML**, not after
hydration — which is what lets crawlers and social previews see them.

## Structured data

`BreadcrumbList` on tool pages (Home → Category → Tool). No `AggregateRating`, `Review` or `Offer`
markup: the site has no real ratings, reviews or prices, and fabricating them violates both
structured-data guidelines and basic honesty.

## Sitemap and robots

`scripts/generate-sitemap.mjs` runs after the build and derives everything from `catalog.json`:

- one `<url>` per indexable page, with `hreflang` alternates
- `favorites/`, `recent/` and `settings/` are excluded (user-specific, no crawlable content)
- `planned` tools are excluded, because they have no usable content
- `robots.txt` disallows the same user-specific paths and points at the sitemap

Set `SITE_URL` in CI so canonical URLs, `hreflang` and `sitemap.xml` use the real origin rather than
the `https://toolbox.example` placeholder.

## Content rules

- Every tool ships real usage text and FAQs in both languages — no keyword-stuffed filler.
- Planned tools are marked `noindex`-equivalent by exclusion from the sitemap and by rendering a
  "not available" panel rather than thin content.
- Internal linking is structural: home → categories → tools → related tools → footer.
- 404 pages set `<meta name="robots" content="noindex">`.

## Pre-launch checklist

1. `npm run build` and confirm `dist/zh/tools/json-formatter/index.html` contains the tool markup.
2. Confirm `dist/sitemap.xml` uses the production domain (`SITE_URL`).
3. Submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.
4. Verify a handful of tool pages in the Rich Results Test (BreadcrumbList).
5. Check mobile rendering — tool layouts must reflow, not shrink.
