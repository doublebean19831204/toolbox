import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN'
import enUS from './locales/en-US'
import type { Locale } from '@/types'

export const SUPPORTED_LOCALES: Locale[] = ['zh', 'en']

export const LOCALE_LABELS: Record<Locale, string> = { zh: '简体中文', en: 'English' }

export function createAppI18n(initialLocale: Locale = 'zh') {
  return createI18n({
    legacy: false,
    locale: initialLocale,
    fallbackLocale: 'en',
    messages: { zh: zhCN, en: enUS },
    missingWarn: false,
    fallbackWarn: false,
  })
}

export type AppI18n = ReturnType<typeof createAppI18n>