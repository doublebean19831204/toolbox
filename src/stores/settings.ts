import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Locale } from '@/types'

export type ThemeMode = 'dark' | 'light' | 'system'

const THEME_KEY = 'tb:theme'
const LOCALE_KEY = 'tb:locale'
const HISTORY_LIMIT_KEY = 'tb:history-limit'

function readString(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage disabled — settings simply won't persist */
  }
}

function urlLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  const first = window.location.pathname.split('/').filter(Boolean)[0]
  return first === 'zh' || first === 'en' ? first : null
}

export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<ThemeMode>('dark')
  const locale = ref<Locale>(urlLocale() ?? 'zh')
  const historyLimit = ref(12)

  function hydrate() {
    const storedTheme = readString(THEME_KEY)
    if (storedTheme === 'dark' || storedTheme === 'light' || storedTheme === 'system') {
      theme.value = storedTheme
    }
    const storedLocale = readString(LOCALE_KEY)
    if (storedLocale === 'zh' || storedLocale === 'en') locale.value = storedLocale
    const storedLimit = readString(HISTORY_LIMIT_KEY)
        // Number(null) is 0, so only parse when a value was actually stored.
        if (storedLimit !== null) {
          const limit = Number(storedLimit)
          if (Number.isFinite(limit) && limit >= 0 && limit <= 100) historyLimit.value = limit
        }
  }

  function applyTheme() {
    if (typeof document === 'undefined') return
    const prefersDark =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    const resolved = theme.value === 'system' ? (prefersDark ? 'dark' : 'light') : theme.value
    document.documentElement.dataset.theme = resolved
  }

  function setTheme(value: ThemeMode) {
    theme.value = value
    write(THEME_KEY, value)
    applyTheme()
  }

  function setLocale(value: Locale) {
    locale.value = value
    write(LOCALE_KEY, value)
  }

  function setHistoryLimit(value: number) {
    historyLimit.value = Math.max(0, Math.min(100, Math.round(value) || 0))
    write(HISTORY_LIMIT_KEY, String(historyLimit.value))
  }

  watch(theme, applyTheme)

  return { theme, locale, historyLimit, hydrate, applyTheme, setTheme, setLocale, setHistoryLimit }
})