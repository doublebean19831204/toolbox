<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Download, RotateCcw, Trash } from '@lucide/vue'

withDefaults(
  defineProps<{
    title?: string
    /** Renders the standard action bar when any handler is provided. */
    canDownload?: boolean
    canReset?: boolean
    canClear?: boolean
  }>(),
  { title: '', canDownload: false, canReset: false, canClear: false },
)

const emit = defineEmits<{ download: []; reset: []; clear: [] }>()
const { t } = useI18n()
</script>

<template>
  <section class="panel">
    <header v-if="title || $slots.actions || canDownload || canReset || canClear" class="panel__bar">
      <h2 class="panel__title">{{ title }}</h2>

      <div class="panel__actions">
        <slot name="actions" />
        <button v-if="canReset" type="button" class="tb-btn tb-btn--ghost tb-btn--sm" @click="emit('reset')">
          <RotateCcw :size="13" /> {{ t('common.reset') }}
        </button>
        <button v-if="canClear" type="button" class="tb-btn tb-btn--ghost tb-btn--sm" @click="emit('clear')">
          <Trash :size="13" /> {{ t('common.clear') }}
        </button>
        <button v-if="canDownload" type="button" class="tb-btn tb-btn--sm" @click="emit('download')">
          <Download :size="13" /> {{ t('common.download') }}
        </button>
      </div>
    </header>

    <div class="panel__body">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="panel__footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<style scoped>
.panel {
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
  box-shadow: var(--tb-shadow);
  overflow: hidden;
}

/* Header is a label + actions row: no chrome dots, no fake window bar. */
.panel__bar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 8px 10px 8px 16px;
  background: var(--tb-surface-2);
  border-bottom: 1px solid var(--tb-border);
}

.panel__title {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--tb-font-mono);
  font-size: var(--tb-text-xs);
  font-weight: 560;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.panel__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  flex: 0 0 auto;
}

.panel__body {
  padding: 14px;
}

.panel__footer {
  padding: 10px 14px;
  border-top: 1px solid var(--tb-border);
  background: var(--tb-bg-alt);
}
</style>