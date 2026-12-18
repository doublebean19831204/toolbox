<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { Circle, ShieldCheck, Globe } from '@lucide/vue'
import type { ToolDefinition } from '@/types'
import type { Locale } from '@/types'

const props = defineProps<{ tool: ToolDefinition; locale: Locale }>()
const { t } = useI18n()

const local = computed(() => props.tool.privacy.mode === 'local')
</script>

<template>
  <div class="privacy" :class="{ 'privacy--external': !local }">
    <div class="privacy__head">
      <span class="privacy__icon">
        <ShieldCheck v-if="local" :size="14" />
        <Globe v-else :size="14" />
      </span>
      <span class="privacy__label">{{ t('tool.privacy') }}</span>
      <span class="tb-tag" :class="local ? 'tb-tag--accent' : 'tb-tag--warn'">
        <Circle :size="7" fill="currentColor" />
        {{ local ? t('common.localOnly') : t('common.needsNetwork') }}
      </span>
    </div>
    <p class="privacy__text">{{ tool.privacy.description[locale] }}</p>
  </div>
</template>

<style scoped>
.privacy {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 11px 13px;
  border: 1px solid var(--tb-border);
  border-left: 3px solid var(--tb-accent);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
}

.privacy--external {
  border-left-color: var(--tb-warn);
}

.privacy__head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.privacy__icon {
  display: grid;
  place-items: center;
  color: var(--tb-accent);
}

.privacy--external .privacy__icon {
  color: var(--tb-warn);
}

.privacy__label {
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.privacy__text {
  margin: 0;
  font-size: 12.5px;
  color: var(--tb-text-dim);
  line-height: 1.55;
}
</style>