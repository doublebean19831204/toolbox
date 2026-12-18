import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import type { Locale } from '@/types'

/**
 * The deployed origin, used for absolute canonical/hreflang URLs. Set
 * `VITE_SITE_URL` at build time (see docs/DEPLOYMENT.md); the placeholder keeps
 * local builds honest about being unconfigured rather than silently wrong.
 */
const rawSiteUrl = (import.meta.env.VITE_SITE_URL ?? 'https://toolbox.example').replace(/\/$/, '')

/** Base path the app is served from, e.g. `/toolbox` on a GitHub Pages project site. */
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '')

/**
 * If the configured site URL already ends with the base path (a natural thing to
 * write for a project site, e.g. `https://user.github.io/toolbox/`), strip it so
 * `absoluteUrl` does not emit `/toolbox/toolbox/...` — that double prefix shipped
 * in an earlier build and produced canonical URLs pointing at 404s.
 */
export const SITE_URL = BASE_PATH && rawSiteUrl.endsWith(BASE_PATH)
  ? rawSiteUrl.slice(0, -BASE_PATH.length)
  : rawSiteUrl

const HREFLANG: Record<Locale, string> = { zh: 'zh-CN', en: 'en' }

export interface SeoHeadInput {
  title: string
  description: string
  locale: Locale
  /** Path without locale prefix, e.g. `tools/json-formatter`. Use '' for home. */
  path: string
  /** User-specific pages must not be indexed. */
  noindex?: boolean
  /** JSON-LD object serialized into a script tag. */
  jsonLd?: Record<string, unknown>
}

/** Absolute URL for a locale + app path, honouring the deployment base path. */
export function absoluteUrl(locale: Locale, path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, '')
  return `${SITE_URL}${BASE_PATH}/${locale}/${clean ? `${clean}/` : ''}`
}

/**
 * Registers title, description, canonical, reciprocal hreflang and optional
 * structured data. Every route uses this so canonical coverage cannot drift page
 * by page — an earlier version only emitted it for home and tool pages, leaving
 * 31 pages without a canonical URL.
 */
export function useSeoHead(input: SeoHeadInput) {
  const url = computed(() => absoluteUrl(input.locale, input.path))
  const other: Locale = input.locale === 'zh' ? 'en' : 'zh'

  useHead(() => ({
    title: input.title,
    htmlAttrs: { lang: HREFLANG[input.locale] },
    meta: [
      { name: 'description', content: input.description },
      ...(input.noindex ? [{ name: 'robots', content: 'noindex' }] : []),
      { property: 'og:title', content: input.title },
      { property: 'og:description', content: input.description },
      { property: 'og:type', content: 'website' },
    ],
    link: [
      { rel: 'canonical', href: url.value },
      { rel: 'alternate', hreflang: HREFLANG[input.locale], href: url.value },
      { rel: 'alternate', hreflang: HREFLANG[other], href: absoluteUrl(other, input.path) },
    ],
    ...(input.jsonLd ? [{ script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(input.jsonLd) }] }] : {}),
  }))
}