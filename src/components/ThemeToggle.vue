<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { Monitor, Moon, Sun } from '@lucide/vue'
import { useSettingsStore, type ThemeMode } from '@/stores/settings'
import { useI18n } from 'vue-i18n'

const settings = useSettingsStore()
const { t } = useI18n()

const options: Array<{ value: ThemeMode; icon: typeof Sun; label: string }> = [
  { value: 'dark', icon: Moon, label: 'common.themeDark' },
  { value: 'light', icon: Sun, label: 'common.themeLight' },
  { value: 'system', icon: Monitor, label: 'common.themeSystem' },
]

function syncSystem() {
  if (settings.theme === 'system') settings.applyTheme()
}

onMounted(() => window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', syncSystem))
onUnmounted(() =>
  window.matchMedia?.('(prefers-color-scheme: dark)').removeEventListener('change', syncSystem),
)
</script>

<template>
  <div class="theme-toggle" role="group" :aria-label="t('common.theme')">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="theme-toggle__btn"
      :class="{ 'is-active': settings.theme === option.value }"
      :title="t(option.label)"
      :aria-pressed="settings.theme === option.value"
      @click="settings.setTheme(option.value)"
    >
      <component :is="option.icon" :size="15" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.theme-toggle {
  display: inline-flex;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  background: var(--tb-bg-alt);
}

.theme-toggle__btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 28px;
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.theme-toggle__btn:hover {
  color: var(--tb-text);
}

.theme-toggle__btn.is-active {
  background: rgba(57, 255, 136, 0.14);
  color: var(--tb-accent);
}

:root[data-theme='light'] .theme-toggle__btn.is-active {
  background: rgba(15, 157, 88, 0.14);
}
</style>