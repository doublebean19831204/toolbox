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
    <header class="panel__bar">
      <span class="panel__dot panel__dot--accent" />
      <span class="panel__dot panel__dot--cyan" />
      <span class="panel__dot panel__dot--violet" />
      <span class="panel__title">{{ title }}</span>
      <div class="panel__actions">
        <slot name="actions" />
        <button v-if="canReset" type="button" class="tb-btn tb-btn--sm" @click="emit('reset')">
          <RotateCcw :size="13" /> {{ t('common.reset') }}
        </button>
        <button v-if="canClear" type="button" class="tb-btn tb-btn--sm" @click="emit('clear')">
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
  overflow: hidden;
}

.panel__bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--tb-bg-alt);
  border-bottom: 1px solid var(--tb-border);
}

.panel__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--tb-border-strong);
}

.panel__dot--accent {
  background: var(--tb-accent);
}

.panel__dot--cyan {
  background: var(--tb-cyan);
}

.panel__dot--violet {
  background: var(--tb-violet);
}

.panel__title {
  margin-left: 6px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.panel__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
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