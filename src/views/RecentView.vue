<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { Clock, Trash } from '@lucide/vue'
import { useRecentStore } from '@/stores/recent'
import { toolsById } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import ToolGrid from '@/components/ToolGrid.vue'

const { t } = useI18n()
const { locale, localePath } = useLocale()
const recent = useRecentStore()

const items = computed(() =>
  recent.entries.map((entry) => toolsById.get(entry.id)).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool)),
)

onMounted(() => recent.hydrate())

useSeoHead({
  title: `${t('recent.title')} — ToolBox`,
  description: t('recent.emptyHint'),
  locale: locale.value,
  path: 'recent',
  noindex: true,
})
</script>

<template>
  <div class="tb-container tb-page">
    <header class="head">
      <h1><Clock :size="18" /> {{ t('recent.title') }}</h1>
      <button v-if="items.length" type="button" class="tb-btn tb-btn--sm tb-btn--danger" @click="recent.clear()">
        <Trash :size="13" /> {{ t('recent.clear') }}
      </button>
    </header>

    <ToolGrid v-if="items.length" :tools="items" />

    <div v-else class="empty">
      <p class="empty__title">{{ t('recent.empty') }}</p>
      <p class="empty__body">{{ t('recent.emptyHint') }}</p>
      <RouterLink :to="localePath('tools')" class="tb-btn tb-btn--primary">{{ t('nav.tools') }}</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--tb-border);
}

.head h1 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 22px;
  color: var(--tb-text);
}

.head h1 svg {
  color: var(--tb-cyan);
}

.empty {
  padding: 56px 16px;
  text-align: center;
}

.empty__title {
  margin: 0 0 6px;
  font-family: var(--tb-font-mono);
  font-size: 15px;
  color: var(--tb-text);
}

.empty__body {
  margin: 0 0 18px;
  font-size: 13px;
  color: var(--tb-text-dim);
}
</style>