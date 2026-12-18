<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { ChevronRight } from '@lucide/vue'
import { categories, getCategory, toolsInCategory } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import ToolGrid from '@/components/ToolGrid.vue'
import NotFoundView from './NotFoundView.vue'

const { t } = useI18n()
const { locale, localePath } = useLocale()
const route = useRoute()

const category = computed(() => getCategory(String(route.params.category)))
const items = computed(() => (category.value ? toolsInCategory(category.value.id) : []))
const related = computed(() =>
  categories.filter((item) => item.id !== category.value?.id).slice(0, 4),
)

const current = category.value
useSeoHead({
  title: current
    ? locale.value === 'zh'
      ? `${current.name.zh} — 在线工具 | ToolBox`
      : `${current.name.en} tools | ToolBox`
    : '404 — ToolBox',
  description: current?.description[locale.value] ?? t('notFound.hint'),
  locale: locale.value,
  path: current ? `tools/${current.id}` : '404',
  noindex: !current,
})
</script>

<template>
  <div v-if="category" class="tb-container tb-page">
    <nav class="crumbs" :aria-label="t('nav.tools')">
      <RouterLink :to="localePath('tools')">{{ t('nav.tools') }}</RouterLink>
      <ChevronRight :size="12" />
      <span>{{ category.name[locale] }}</span>
    </nav>

    <header class="head">
      <div class="head__code">{{ category.code }}</div>
      <h1>{{ category.name[locale] }}</h1>
      <p class="head__en">{{ category.name[locale === 'zh' ? 'en' : 'zh'] }}</p>
      <p class="head__desc">{{ category.description[locale] }}</p>
      <p class="head__count">{{ t('category.toolsCount', { count: items.length }) }}</p>
    </header>

    <ToolGrid :tools="items" />

    <section class="related">
      <h2>{{ t('category.related') }}</h2>
      <div class="related__list">
        <RouterLink
          v-for="item in related"
          :key="item.id"
          :to="localePath(`tools/${item.id}`)"
          class="related__item"
        >
          <span class="related__code">{{ item.code }}</span>
          {{ item.name[locale] }}
        </RouterLink>
      </div>
    </section>
  </div>

  <NotFoundView v-else />
</template>

<style scoped>
.crumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.crumbs a {
  color: var(--tb-text-dim);
}

.crumbs a:hover {
  color: var(--tb-cyan);
}

.head {
  margin-bottom: 22px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--tb-border);
}

.head__code {
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--tb-accent);
}

.head h1 {
  margin: 6px 0 2px;
  font-family: var(--tb-font-mono);
  font-size: 26px;
  color: var(--tb-text);
}

.head__en {
  margin: 0 0 10px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--tb-text-dim);
  text-transform: uppercase;
}

.head__desc {
  max-width: 640px;
  margin: 0 0 8px;
  font-size: 13.5px;
  color: var(--tb-text-dim);
}

.head__count {
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-cyan);
}

.related {
  margin-top: 36px;
  padding-top: 20px;
  border-top: 1px solid var(--tb-border);
}

.related h2 {
  margin: 0 0 12px;
  font-family: var(--tb-font-mono);
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--tb-text);
}

.related__list {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.related__item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-surface);
  color: var(--tb-text);
  font-size: 12.5px;
}

.related__item:hover {
  border-color: var(--tb-cyan);
  text-decoration: none;
}

.related__code {
  font-family: var(--tb-font-mono);
  font-size: 10px;
  color: var(--tb-cyan);
}
</style>