<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ChevronRight, Star } from '@lucide/vue'
import { availableTools, getCategory, getTool } from '@/data/tools'
import { cachedToolComponent } from '@/data/toolComponents'
import { useSeoHead, absoluteUrl } from '@/composables/useSeoHead'
import { useLocale } from '@/composables/useLocale'
import { useFavoritesStore } from '@/stores/favorites'
import { useRecentStore } from '@/stores/recent'
import { useSettingsStore } from '@/stores/settings'
import PrivacyNote from '@/components/PrivacyNote.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import NotFoundView from './NotFoundView.vue'

const { t } = useI18n()
const { locale, localePath } = useLocale()
const route = useRoute()
const favorites = useFavoritesStore()
const recent = useRecentStore()
const settings = useSettingsStore()

const tool = computed(() => getTool(String(route.params.slug)))
const category = computed(() => (tool.value ? getCategory(tool.value.category) : undefined))
const isAvailable = computed(() => tool.value?.status === 'available')

const toolComponent = computed<Component | null>(() =>
  tool.value?.isRenderable() ? (cachedToolComponent(tool.value.id) ?? null) : null,
)
const loadError = ref('')

const related = computed(() =>
  tool.value
    ? availableTools.filter((item) => item.category === tool.value?.category && item.id !== tool.value?.id).slice(0, 4)
    : [],
)

watch(
  tool,
  (current) => {
    loadError.value = ''
    if (current && current.isRenderable()) recent.record(current.id, settings.historyLimit)
  },
  { immediate: true },
)

const current = tool.value
const seoPath = current ? `tools/${current.slug}` : '404'
useSeoHead({
  title: current ? current.seo.title[locale.value] : '404 — ToolBox',
  description: current ? current.seo.description[locale.value] : t('notFound.hint'),
  locale: locale.value,
  path: seoPath,
  noindex: !current,
  jsonLd: current
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('nav.tools'), item: absoluteUrl(locale.value, 'tools') },
          {
            '@type': 'ListItem',
            position: 2,
            name: category.value?.name[locale.value] ?? '',
            item: absoluteUrl(locale.value, `tools/${current.category}`),
          },
          { '@type': 'ListItem', position: 3, name: current.name[locale.value], item: absoluteUrl(locale.value, seoPath) },
        ],
      }
    : undefined,
})

const favorite = computed(() => (tool.value ? favorites.has(tool.value.id) : false))
</script>

<template>
  <div v-if="tool" class="tb-container tb-page">
    <nav class="crumbs" :aria-label="t('nav.tools')">
      <RouterLink :to="localePath('tools')">{{ t('nav.tools') }}</RouterLink>
      <ChevronRight :size="12" />
      <RouterLink :to="localePath(`tools/${tool.category}`)">{{ category?.name[locale] }}</RouterLink>
      <ChevronRight :size="12" />
      <span>{{ tool.name[locale] }}</span>
    </nav>

    <header class="head">
      <div class="head__icon"><ToolIcon :name="tool.icon" :size="22" /></div>
      <div class="head__text">
        <h1>{{ tool.name[locale] }}</h1>
        <p class="head__en">{{ tool.name[locale === 'zh' ? 'en' : 'zh'] }} · {{ tool.id }}</p>
        <p class="head__desc">{{ tool.description[locale] }}</p>
      </div>
      <button
        type="button"
        class="head__fav"
        :class="{ 'is-active': favorite }"
        :aria-pressed="favorite"
        :aria-label="favorite ? t('tools.removeFavorite') : t('tools.addFavorite')"
        @click="favorites.toggle(tool.id)"
      >
        <Star :size="16" :fill="favorite ? 'currentColor' : 'none'" />
      </button>
    </header>

    <PrivacyNote :tool="tool" :locale="locale" class="privacy-slot" />

    <div v-if="!isAvailable" class="planned">
      <h2>{{ t('tool.planned') }}</h2>
      <p>{{ t('tool.plannedHint') }}</p>
    </div>

    <template v-else>
      <p v-if="loadError" class="tb-error">{{ loadError }}</p>
          <component :is="toolComponent" v-else-if="toolComponent" :locale="locale" />
          <p v-else class="loading">{{ t('common.loading') }}</p>
    </template>

    <section v-if="related.length" class="related">
      <h2>{{ t('tool.related') }}</h2>
      <div class="related__list">
        <RouterLink
          v-for="item in related"
          :key="item.id"
          :to="localePath(`tools/${item.slug}`)"
          class="related__item"
        >
          <ToolIcon :name="item.icon" :size="15" />
          <span>{{ item.name[locale] }}</span>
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
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  font-size: var(--tb-text-xs);
  color: var(--tb-text-dim);
}

.crumbs a {
  color: var(--tb-text-dim);
}

.crumbs a:hover {
  color: var(--tb-text);
  text-decoration: none;
}

.crumbs span {
  color: var(--tb-text-2);
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--tb-border);
}

.head__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex: 0 0 auto;
  border-radius: var(--tb-radius);
  background: var(--tb-accent-soft);
  color: var(--tb-accent-strong);
}

.head__text {
  flex: 1;
  min-width: 0;
}

.head h1 {
  margin-bottom: 4px;
  font-size: var(--tb-text-2xl);
  font-weight: 680;
  letter-spacing: -0.025em;
}

.head__en {
  margin-bottom: 10px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.head__desc {
  max-width: 60em;
  color: var(--tb-text-2);
  font-size: var(--tb-text-base);
}

.head__fav {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
  transition:
    color 0.14s ease,
    border-color 0.14s ease,
    background-color 0.14s ease;
}

.head__fav:hover {
  color: var(--tb-text);
  border-color: var(--tb-border-strong);
  background: var(--tb-bg-alt);
}

.head__fav.is-active {
  color: var(--tb-warn);
  border-color: color-mix(in srgb, var(--tb-warn) 45%, transparent);
  background: var(--tb-warn-soft);
}

.privacy-slot {
  margin: 20px 0;
}
.planned {
  margin: 20px 0;
  padding: 22px;
  border: 1px dashed var(--tb-border-strong);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
  text-align: center;
}

.planned h2 {
  margin: 0 0 6px;
  font-family: var(--tb-font-mono);
  font-size: 15px;
  color: var(--tb-warn);
}

.planned p {
  margin: 0;
  font-size: var(--tb-text-sm);
  color: var(--tb-text-2);
}

.loading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 28px;
  justify-content: center;
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
  color: var(--tb-text-dim);
}

.loading__spin {
  animation: spin 1s linear infinite;
  color: var(--tb-accent);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.related {
  margin-top: 34px;
  padding-top: 18px;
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
  gap: 9px;
  flex-wrap: wrap;
}

.related__item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 11px;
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
</style>