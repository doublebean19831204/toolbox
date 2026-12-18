import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { Locale } from '@/types'
import { useSettingsStore } from '@/stores/settings'

/**
 * The `:lang` path segment is the single source of truth for the active locale.
 * It keeps SSG pages, hreflang alternates and shared links consistent, and it
 * mirrors the choice into the settings store so the header stays in sync.
 */
export function useLocale() {
  const route = useRoute()
  const settings = useSettingsStore()
  const { locale } = useI18n({ useScope: 'global' })

  const active = computed<Locale>(() => (route.params.lang === 'en' ? 'en' : 'zh'))

  watchEffect(() => {
    const next = active.value
    if (locale.value !== next) locale.value = next
    if (settings.locale !== next) settings.setLocale(next)
  })

  /** Build a locale-aware path: `localePath('tools')` → `/zh/tools/`. */
  function localePath(path: string): string {
    const clean = path.replace(/^\/+|\/+$/g, '')
    return clean ? `/${active.value}/${clean}/` : `/${active.value}/`
  }

  return { locale: active, localePath }
}