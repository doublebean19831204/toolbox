<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Star } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import ToolIcon from './ToolIcon.vue'
import { useSettingsStore } from '@/stores/settings'
import { useFavoritesStore } from '@/stores/favorites'
import type { ToolDefinition } from '@/types'

const props = defineProps<{ tool: ToolDefinition }>()
const { t } = useI18n()
const settings = useSettingsStore()
const favorites = useFavoritesStore()

const favorite = computed(() => favorites.has(props.tool.id))
const isPlanned = computed(() => props.tool.status !== 'available')
</script>

<template>
  <article class="card" :class="{ 'is-planned': isPlanned }">
    <RouterLink :to="`/${settings.locale}/tools/${tool.slug}/`" class="card__body">
      <span class="card__icon"><ToolIcon :name="tool.icon" :size="17" /></span>

      <h3 class="card__title">{{ tool.name[settings.locale] }}</h3>
      <p class="card__desc">{{ tool.description[settings.locale] }}</p>

      <span class="card__meta">
        <span class="card__id">{{ tool.id }}</span>
        <span v-if="isPlanned" class="card__status">{{ t('common.statusPlanned') }}</span>
      </span>
    </RouterLink>

    <button
      type="button"
      class="card__fav"
      :class="{ 'is-active': favorite }"
      :aria-label="favorite ? t('tools.removeFavorite') : t('tools.addFavorite')"
      :aria-pressed="favorite"
      @click.stop.prevent="favorites.toggle(tool.id)"
    >
      <Star :size="14" :fill="favorite ? 'currentColor' : 'none'" />
    </button>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    transform 0.16s ease;
}

/* Hover raises the surface, not the colour — keeps the grid calm. */
.card:hover {
  border-color: var(--tb-border-strong);
  background: var(--tb-surface-2);
  transform: translateY(-1px);
}

.card.is-planned {
  opacity: 0.55;
}

.card__body {
  display: flex;
  flex-direction: column;
  padding: 16px 16px 13px;
  color: inherit;
}

.card__body:hover {
  text-decoration: none;
}

.card__icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-bottom: 13px;
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  color: var(--tb-text-2);
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.card:hover .card__icon {
  background: var(--tb-accent-soft);
  color: var(--tb-accent-strong);
}

.card__title {
  margin-bottom: 5px;
  font-size: var(--tb-text-base);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--tb-text);
}

.card__desc {
  /* Two lines max keeps every card the same height in the grid. */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--tb-text-2);
  font-size: var(--tb-text-sm);
  line-height: 1.5;
}

.card__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
}

.card__id {
  font-family: var(--tb-font-mono);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--tb-text-dim);
}

.card__status {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--tb-warn-soft);
  color: var(--tb-warn);
  font-size: 10px;
  font-weight: 560;
}

.card__fav {
  position: absolute;
  top: 11px;
  right: 11px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: var(--tb-radius-sm);
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
  /* Hidden until hover keeps the default grid free of 60 extra icons. */
  opacity: 0;
  transition:
    opacity 0.14s ease,
    color 0.14s ease,
    background-color 0.14s ease;
}

.card:hover .card__fav,
.card__fav:focus-visible,
.card__fav.is-active {
  opacity: 1;
}

.card__fav:hover {
  background: var(--tb-bg-alt);
  color: var(--tb-warn);
}

.card__fav.is-active {
  color: var(--tb-warn);
}

@media (hover: none) {
  /* Touch devices have no hover: always show the control. */
  .card__fav {
    opacity: 1;
  }
}
</style>