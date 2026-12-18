import { ViteSSG } from 'vite-ssg'
import { createPinia } from 'pinia'
import App from './App.vue'
import { routerOptions, allStaticPaths } from './router'
import { createAppI18n } from './i18n'
import { useSettingsStore } from './stores/settings'
import { useFavoritesStore } from './stores/favorites'
import { useRecentStore } from './stores/recent'
import { getTool } from './data/tools'
import type { Locale } from './types'
import './styles/global.css'

export const createApp = ViteSSG(App, routerOptions, ({ app, router, isClient }) => {
  const pinia = createPinia()
  app.use(pinia)

  const settings = useSettingsStore(pinia)
  if (isClient) settings.hydrate()

  const locale: Locale = settings.locale === 'en' ? 'en' : 'zh'
  app.use(createAppI18n(locale))

  if (isClient) {
    settings.applyTheme()
    useFavoritesStore(pinia).hydrate()
    useRecentStore(pinia).hydrate()
  }

  // Resolve the tool chunk inside the navigation guard. Router guards are
  // awaited by both SSG and the client, so the tool page always renders its
  // real component instead of a loading placeholder.
  router.beforeEach(async (to) => {
    if (to.name !== 'tool') return true
    const tool = getTool(String(to.params.slug))
    if (tool?.isRenderable()) {
      await tool.component().catch(() => undefined)
    }
    return true
  })

  // Keep the settings store in sync when navigation changes the `:lang` segment.
  router.afterEach((to) => {
    const next: Locale = to.params.lang === 'en' ? 'en' : 'zh'
    if (settings.locale !== next) settings.setLocale(next)
  })
})

/** Read by `ssgOptions.includedRoutes` in vite.config.ts. */
export function includedRoutes() {
  return allStaticPaths()
}