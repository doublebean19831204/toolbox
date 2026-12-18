// Relative import (not the `@` alias) so this module also loads inside
// `vite.config.ts`, which is evaluated before aliases are resolved.
import catalog from '../data/catalog.json'

/**
 * Every URL that must exist as a static HTML file. Kept dependency-free so both
 * the router and `vite.config.ts` (which runs in Node, before the app boots) can
 * import it without pulling Vue into the config process.
 */
export const STATIC_LOCALES = ['zh', 'en'] as const

export function allStaticPaths(): string[] {
  const paths: string[] = []
  for (const locale of STATIC_LOCALES) {
    paths.push(
      `/${locale}/`,
      `/${locale}/tools/`,
      `/${locale}/favorites/`,
      `/${locale}/recent/`,
      `/${locale}/about/`,
      `/${locale}/privacy/`,
      `/${locale}/terms/`,
      `/${locale}/settings/`,
    )
    for (const category of catalog.categories) paths.push(`/${locale}/tools/${category.id}/`)
    for (const tool of catalog.tools) paths.push(`/${locale}/tools/${tool.slug}/`)
  }
  return paths
}