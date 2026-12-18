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
  <div class="card" :class="{ 'card--planned': isPlanned }">
    <RouterLink :to="`/${settings.locale}/tools/${tool.slug}/`" class="card__link">
      <div class="card__top">
        <span class="card__icon"><ToolIcon :name="tool.icon" :size="18" /></span>
        <span class="card__id">{{ tool.id }}</span>
        <span v-if="isPlanned" class="tb-tag tb-tag--warn card__status">{{ t('common.statusPlanned') }}</span>
      </div>
      <h3 class="card__title">{{ tool.name[settings.locale] }}</h3>
      <p class="card__desc">{{ tool.description[settings.locale] }}</p>
    </RouterLink>

    <button
      type="button"
      class="card__fav"
      :class="{ 'is-active': favorite }"
      :aria-label="favorite ? t('tools.removeFavorite') : t('tools.addFavorite')"
      :aria-pressed="favorite"
      @click.stop="favorites.toggle(tool.id)"
    >
      <Star :size="14" :fill="favorite ? 'currentColor' : 'none'" />
    </button>
  </div>
</template>

<style scoped>
.card {
  position: relative;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
  transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.card:hover {
  border-color: var(--tb-accent);
  box-shadow: var(--tb-glow-accent);
  transform: translateY(-2px);
}

.card--planned {
  opacity: 0.62;
}

.card__link {
  display: block;
  padding: 14px 15px 15px;
  color: inherit;
}

.card__link:hover {
  text-decoration: none;
}

.card__top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.card__icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: var(--tb-radius);
  border: 1px solid var(--tb-border);
  background: var(--tb-input);
  color: var(--tb-accent);
}

.card__id {
  font-family: var(--tb-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--tb-text-dim);
}

.card__status {
  margin-left: auto;
}

.card__title {
  margin: 0 0 5px;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--tb-text);
}

.card__desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--tb-text-dim);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card__fav {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: var(--tb-radius);
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
  transition: color 0.15s ease;
}

.card__fav:hover {
  color: var(--tb-warn);
  border-color: var(--tb-border);
}

.card__fav.is-active {
  color: var(--tb-warn);
}
</style>