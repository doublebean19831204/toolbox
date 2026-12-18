<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { Search, X } from '@lucide/vue'
import { availableTools, categories, tools } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import ToolGrid from '@/components/ToolGrid.vue'
import type { ToolStatus } from '@/types'

const { t } = useI18n()
const { locale, localePath } = useLocale()

const query = ref('')
const category = ref<string>('all')
const status = ref<ToolStatus | 'all'>('all')
const sort = ref<'name' | 'category'>('name')

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const list = tools.filter((tool) => {
    if (category.value !== 'all' && tool.category !== category.value) return false
    if (status.value !== 'all' && tool.status !== status.value) return false
    if (!needle) return true
    const haystack = [
      tool.name.zh,
      tool.name.en,
      tool.slug,
      tool.id,
      tool.description[locale.value],
      ...tool.keywords,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle)
  })

  return list.sort((a, b) => {
    if (sort.value === 'category') {
      const byCategory = a.category.localeCompare(b.category)
      if (byCategory !== 0) return byCategory
    }
    return a.name[locale.value].localeCompare(b.name[locale.value], locale.value === 'zh' ? 'zh-CN' : 'en')
  })
})

const summary = computed(() => ({
  count: tools.length,
  available: availableTools.length,
}))

useSeoHead({
  title: locale.value === 'zh' ? '全部工具 — ToolBox' : 'All tools — ToolBox',
  description:
    locale.value === 'zh'
      ? '浏览 ToolBox 全部 60 款在线工具，按分类筛选并搜索。'
      : 'Browse all 60 ToolBox online tools with category filters and search.',
  locale: locale.value,
  path: 'tools',
})

function reset() {
  query.value = ''
  category.value = 'all'
  status.value = 'all'
}
</script>

<template>
  <div class="tb-container tb-page">
    <header class="head">
      <h1>{{ t('tools.title') }}</h1>
      <p class="head__sub">{{ t('tools.subtitle', summary) }}</p>
    </header>

    <div class="filters">
      <label class="filters__search">
        <Search :size="15" aria-hidden="true" />
        <input v-model="query" type="search" :placeholder="t('common.searchPlaceholder')" />
        <button v-if="query" type="button" :aria-label="t('common.clear')" @click="query = ''">
          <X :size="14" />
        </button>
      </label>

      <select v-model="category" class="tb-select filters__select" :aria-label="t('home.categories')">
        <option value="all">{{ t('tools.filterAll') }}</option>
        <option v-for="item in categories" :key="item.id" :value="item.id">
          {{ item.name[locale] }} ({{ item.code }})
        </option>
      </select>

      <select v-model="status" class="tb-select filters__select" :aria-label="t('tools.filterStatus')">
        <option value="all">{{ t('tools.filterStatus') }}: {{ t('tools.filterAll') }}</option>
        <option value="available">{{ t('common.statusAvailable') }}</option>
        <option value="planned">{{ t('common.statusPlanned') }}</option>
      </select>

      <select v-model="sort" class="tb-select filters__select" :aria-label="t('tools.sortName')">
        <option value="name">{{ t('tools.sortName') }}</option>
        <option value="category">{{ t('tools.sortCategory') }}</option>
      </select>
    </div>

    <div class="chips">
      <RouterLink
        v-for="item in categories"
        :key="item.id"
        :to="localePath(`tools/${item.id}`)"
        class="tb-tag chips__item"
      >
        {{ item.name[locale] }}
      </RouterLink>
    </div>

    <p class="count">{{ filtered.length }} / {{ tools.length }}</p>

    <ToolGrid v-if="filtered.length" :tools="filtered" />

    <div v-else class="empty">
      <p class="empty__title">{{ t('tools.emptyTitle') }}</p>
      <p class="empty__body">{{ t('tools.emptyBody') }}</p>
      <button type="button" class="tb-btn" @click="reset">{{ t('common.reset') }}</button>
    </div>
  </div>
</template>

<style scoped>
.head {
  margin-bottom: 18px;
}

.head h1 {
  margin: 0 0 6px;
  font-family: var(--tb-font-mono);
  font-size: 26px;
  color: var(--tb-text);
}

.head__sub {
  margin: 0;
  font-size: 13px;
  color: var(--tb-text-dim);
}

.filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.filters__search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 260px;
  padding: 8px 11px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
  color: var(--tb-text-dim);
}

.filters__search:focus-within {
  border-color: var(--tb-cyan);
}

.filters__search input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--tb-text);
  font-family: var(--tb-font-mono);
  font-size: 13px;
  outline: none;
}

.filters__search button {
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
  display: grid;
  place-items: center;
}

.filters__select {
  flex: 0 1 180px;
  width: auto;
}

.chips {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.chips__item:hover {
  border-color: var(--tb-cyan);
  color: var(--tb-cyan);
  text-decoration: none;
}

.count {
  margin: 0 0 12px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.empty {
  padding: 48px 16px;
  text-align: center;
}

.empty__title {
  margin: 0 0 6px;
  font-family: var(--tb-font-mono);
  font-size: 15px;
  color: var(--tb-text);
}

.empty__body {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--tb-text-dim);
}

@media (max-width: 620px) {
  .filters__select {
    flex: 1 1 100%;
  }
}
</style>