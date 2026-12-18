<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Star, Trash } from '@lucide/vue'
import { useFavoritesStore } from '@/stores/favorites'
import { toolsById } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import { useSeoHead } from '@/composables/useSeoHead'
import ToolGrid from '@/components/ToolGrid.vue'

const { t } = useI18n()
const { locale, localePath } = useLocale()
const favorites = useFavoritesStore()

const items = computed(() =>
  favorites.ids.map((id) => toolsById.get(id)).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool)),
)

onMounted(() => favorites.hydrate())

useSeoHead({
  title: `${t('favorites.title')} — ToolBox`,
  description: t('favorites.emptyHint'),
  locale: locale.value,
  path: 'favorites',
  noindex: true,
})
</script>

<template>
  <div class="tb-container tb-page">
    <header class="head">
      <h1><Star :size="18" /> {{ t('favorites.title') }}</h1>
      <button v-if="items.length" type="button" class="tb-btn tb-btn--sm tb-btn--danger" @click="favorites.clear()">
        <Trash :size="13" /> {{ t('favorites.clear') }}
      </button>
    </header>

    <ToolGrid v-if="items.length" :tools="items" />

    <div v-else class="empty">
      <p class="empty__title">{{ t('favorites.empty') }}</p>
      <p class="empty__body">{{ t('favorites.emptyHint') }}</p>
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
  color: var(--tb-warn);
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