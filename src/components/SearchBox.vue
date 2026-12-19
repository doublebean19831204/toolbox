<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search, ArrowRight, X } from '@lucide/vue'
import { searchTools, nextIndex } from '@/utils/search'
import { useSettingsStore } from '@/stores/settings'
import ToolIcon from './ToolIcon.vue'
import type { Locale } from '@/types'

const { t } = useI18n()
const router = useRouter()
const settings = useSettingsStore()

const open = ref(false)
const query = ref('')
const active = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)

const results = computed(() => searchTools(query.value, settings.locale as Locale, 8))

watch(open, async (value) => {
  if (value) {
    await nextTick()
    inputEl.value?.focus()
  } else {
    query.value = ''
    active.value = 0
  }
})

watch(results, () => {
  active.value = 0
})

function close() {
  open.value = false
}

function go(slug: string) {
  close()
  router.push(`/${settings.locale}/tools/${slug}/`)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close()
    return
  }
  if (!results.value.length) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = nextIndex(active.value, results.value.length, 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = nextIndex(active.value, results.value.length, -1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const hit = results.value[active.value]
    if (hit) go(hit.tool.slug)
  }
}

/** Global `/` shortcut — ignored while typing in a form control. */
function onGlobalKey(event: KeyboardEvent) {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  const tag = target?.tagName.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return
  event.preventDefault()
  open.value = true
}

defineExpose({ open: () => (open.value = true) })

onMounted(() => window.addEventListener('keydown', onGlobalKey))
onUnmounted(() => window.removeEventListener('keydown', onGlobalKey))
</script>

<template>
  <div class="search">
    <button type="button" class="search__trigger" @click="open = true">
      <Search :size="15" aria-hidden="true" />
      <span class="search__trigger-text">{{ t('common.searchPlaceholder') }}</span>
      <kbd class="search__kbd">/</kbd>
    </button>

    <Teleport to="body">
      <div v-if="open" class="search__overlay" @click.self="close">
        <div class="search__panel" role="dialog" aria-modal="true" @keydown="onKeydown">
          <div class="search__head">
            <Search :size="16" aria-hidden="true" />
            <input
              ref="inputEl"
              v-model="query"
              class="search__input"
              type="text"
              :placeholder="t('common.searchPlaceholder')"
              :aria-label="t('common.search')"
            />
            <button type="button" class="search__close" :aria-label="t('common.close')" @click="close">
              <X :size="16" />
            </button>
          </div>

          <ul v-if="results.length" class="search__list" role="listbox">
            <li v-for="(result, index) in results" :key="result.tool.id">
              <button
                type="button"
                class="search__item"
                :class="{ 'is-active': index === active }"
                role="option"
                :aria-selected="index === active"
                @mouseenter="active = index"
                @click="go(result.tool.slug)"
              >
                <ToolIcon :name="result.tool.icon" :size="16" />
                <span class="search__item-name">{{ result.tool.name[settings.locale] }}</span>
                <span class="search__item-cat">{{ result.tool.id }}</span>
                <ArrowRight :size="14" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <p v-else class="search__empty">
            {{ query ? t('tools.emptyTitle') : t('common.searchPlaceholder') }}
          </p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.search__trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 232px;
  padding: 6px 10px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  color: var(--tb-text-dim);
  font-family: inherit;
  font-size: var(--tb-text-sm);
  cursor: pointer;
  transition:
    border-color 0.14s ease,
    color 0.14s ease;
}

.search__trigger:hover {
  border-color: var(--tb-border-strong);
  color: var(--tb-text-2);
}

.search__trigger-text {
  flex: 1;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search__kbd {
  padding: 0 5px;
  border: 1px solid var(--tb-border-strong);
  border-radius: 4px;
  font-family: var(--tb-font-mono);
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--tb-text-dim);
}

/* Overlay: neutral scrim, no colour cast. */
.search__overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  justify-content: center;
  padding: 14vh 16px 16px;
  background: rgba(6, 7, 10, 0.62);
  backdrop-filter: blur(8px);
}

.search__panel {
  width: 100%;
  max-width: 560px;
  max-height: 66vh;
  display: flex;
  flex-direction: column;
  background: var(--tb-surface);
  border: 1px solid var(--tb-border-strong);
  border-radius: var(--tb-radius-lg);
  box-shadow: var(--tb-shadow-lg);
  overflow: hidden;
}

.search__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--tb-border);
  color: var(--tb-text-dim);
}

.search__input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--tb-text);
  font-family: inherit;
  font-size: var(--tb-text-lg);
  font-weight: 500;
  outline: none;
}

.search__input::placeholder {
  color: var(--tb-text-dim);
  font-weight: 400;
}

.search__close {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: var(--tb-radius-sm);
  background: transparent;
  color: var(--tb-text-dim);
  cursor: pointer;
}

.search__close:hover {
  background: var(--tb-bg-alt);
  color: var(--tb-text);
}

.search__list {
  list-style: none;
  margin: 0;
  padding: 8px;
  overflow-y: auto;
}

.search__item {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 9px 11px;
  border: 0;
  border-radius: var(--tb-radius);
  background: transparent;
  color: var(--tb-text);
  font-family: inherit;
  font-size: var(--tb-text-sm);
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.12s ease,
    color 0.12s ease;
}

.search__item.is-active {
  background: var(--tb-accent-soft);
  color: var(--tb-text);
}

.search__item.is-active .search__item-cat {
  color: var(--tb-accent-strong);
}

.search__item-name {
  flex: 1;
  font-weight: 500;
}

.search__item-cat {
  font-family: var(--tb-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--tb-text-dim);
}

.search__empty {
  margin: 0;
  padding: 28px 16px;
  text-align: center;
  font-size: var(--tb-text-sm);
  color: var(--tb-text-dim);
}

@media (max-width: 720px) {
  .search__trigger {
    width: 34px;
    justify-content: center;
    padding: 6px;
    border-color: transparent;
    background: transparent;
  }

  .search__trigger-text,
  .search__kbd {
    display: none;
  }
}
</style>
