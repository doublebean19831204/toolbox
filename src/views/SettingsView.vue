<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { Trash } from '@lucide/vue'
import { useLocale } from '@/composables/useLocale'
import { useSettingsStore, type ThemeMode } from '@/stores/settings'
import { useFavoritesStore } from '@/stores/favorites'
import { useRecentStore } from '@/stores/recent'
import type { Locale } from '@/types'

const { t } = useI18n()
const { locale } = useLocale()
const settings = useSettingsStore()
const favorites = useFavoritesStore()
const recent = useRecentStore()

const themes: Array<{ value: ThemeMode; key: string }> = [
  { value: 'dark', key: 'common.themeDark' },
  { value: 'light', key: 'common.themeLight' },
  { value: 'system', key: 'common.themeSystem' },
]

const locales: Locale[] = ['zh', 'en']

onMounted(() => {
  favorites.hydrate()
  recent.hydrate()
})

useSeoHead({
  title: `${t('settings.title')} — ToolBox`,
  description: t('settings.storageNote'),
  locale: locale.value,
  path: 'settings',
  noindex: true,
})
</script>

<template>
  <div class="tb-container tb-page settings">
    <h1>{{ t('settings.title') }}</h1>

    <section class="group">
      <h2>{{ t('settings.appearance') }}</h2>

      <div class="row">
        <span class="row__label">{{ t('common.theme') }}</span>
        <div class="segmented">
          <button
            v-for="theme in themes"
            :key="theme.value"
            type="button"
            :class="{ 'is-active': settings.theme === theme.value }"
            @click="settings.setTheme(theme.value)"
          >
            {{ t(theme.key) }}
          </button>
        </div>
      </div>

      <div class="row">
        <span class="row__label">{{ t('settings.language') }}</span>
        <div class="segmented">
          <button
            v-for="code in locales"
            :key="code"
            type="button"
            :class="{ 'is-active': settings.locale === code }"
            @click="settings.setLocale(code)"
          >
            {{ code === 'zh' ? '简体中文' : 'English' }}
          </button>
        </div>
      </div>
    </section>

    <section class="group">
      <h2>{{ t('settings.history') }}</h2>

      <div class="row">
        <label class="row__label" for="history-limit">{{ t('settings.historyLimit') }}</label>
        <input
          id="history-limit"
          class="tb-input row__input"
          type="number"
          min="0"
          max="100"
          :value="settings.historyLimit"
          @input="settings.setHistoryLimit(Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <div class="row">
        <span class="row__label">{{ t('settings.clearHistory') }}</span>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--danger" @click="recent.clear()">
          <Trash :size="13" /> {{ t('common.clear') }}
        </button>
      </div>

      <div class="row">
        <span class="row__label">{{ t('settings.clearFavorites') }}</span>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--danger" @click="favorites.clear()">
          <Trash :size="13" /> {{ t('common.clear') }}
        </button>
      </div>

      <p class="note">{{ t('settings.storageNote') }}</p>
    </section>
  </div>
</template>

<style scoped>
.settings {
  max-width: 760px;
}

.settings h1 {
  font-family: var(--tb-font-mono);
  font-size: 24px;
  margin: 0 0 20px;
}

.group {
  margin-bottom: 24px;
  padding: 16px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
}

.group h2 {
  margin: 0 0 14px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 9px 0;
  border-top: 1px solid var(--tb-border);
}

.row:first-of-type {
  border-top: 0;
}

.row__label {
  font-size: 13px;
  color: var(--tb-text);
}

.row__input {
  width: 90px;
}

.segmented {
  display: inline-flex;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
}

.segmented button {
  padding: 6px 12px;
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  font-family: var(--tb-font-mono);
  font-size: 12px;
  cursor: pointer;
}

.segmented button.is-active {
  background: rgba(57, 255, 136, 0.12);
  color: var(--tb-accent);
}

.note {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--tb-text-dim);
}
</style>