<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, X, Settings } from '@lucide/vue'
import { useSettingsStore } from '@/stores/settings'
import ThemeToggle from './ThemeToggle.vue'
import SearchBox from './SearchBox.vue'
import type { Locale } from '@/types'

const { t } = useI18n()
const route = useRoute()
const settings = useSettingsStore()
const mobileOpen = ref(false)

const links = computed(() => [
  { to: `/${settings.locale}/tools/`, label: t('nav.tools') },
  { to: `/${settings.locale}/favorites/`, label: t('nav.favorites') },
  { to: `/${settings.locale}/recent/`, label: t('nav.recent') },
])

const isHome = computed(() => route.name === 'home')

function switchLocale(next: Locale) {
  settings.setLocale(next)
}
</script>

<template>
  <header class="hdr">
    <div class="tb-container hdr__inner">
      <RouterLink
        :to="`/${settings.locale}/`"
        class="hdr__brand"
        :class="{ 'is-current': isHome }"
        @click="mobileOpen = false"
      >
        <span class="hdr__mark" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none">
            <rect x="1" y="1" width="8" height="8" rx="2" fill="currentColor" />
            <rect x="11" y="1" width="8" height="8" rx="2" fill="currentColor" opacity=".38" />
            <rect x="1" y="11" width="8" height="8" rx="2" fill="currentColor" opacity=".38" />
            <rect x="11" y="11" width="8" height="8" rx="2" fill="currentColor" />
          </svg>
        </span>
        <span class="hdr__wordmark">{{ t('brand.name') }}</span>
      </RouterLink>

      <nav class="hdr__nav" aria-label="Main">
        <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="hdr__link">
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="hdr__actions">
        <SearchBox />

        <div class="hdr__lang">
          <button
            v-for="code in (['zh', 'en'] as Locale[])"
            :key="code"
            type="button"
            class="hdr__lang-btn"
            :class="{ 'is-active': settings.locale === code }"
            :aria-pressed="settings.locale === code"
            @click="switchLocale(code)"
          >
            {{ code === 'zh' ? '中' : 'EN' }}
          </button>
        </div>

        <ThemeToggle />

        <RouterLink
          :to="`/${settings.locale}/settings/`"
          class="hdr__icon"
          :aria-label="t('nav.settings')"
        >
          <Settings :size="16" />
        </RouterLink>

        <button
          type="button"
          class="hdr__icon hdr__burger"
          :aria-label="mobileOpen ? t('common.close') : t('nav.tools')"
          :aria-expanded="mobileOpen"
          @click="mobileOpen = !mobileOpen"
        >
          <X v-if="mobileOpen" :size="17" />
          <Menu v-else :size="17" />
        </button>
      </div>
    </div>

    <Transition name="sheet">
      <div v-if="mobileOpen" class="hdr__sheet">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="hdr__sheet-link"
          @click="mobileOpen = false"
        >
          {{ link.label }}
        </RouterLink>
        <RouterLink
          :to="`/${settings.locale}/settings/`"
          class="hdr__sheet-link"
          @click="mobileOpen = false"
        >
          {{ t('nav.settings') }}
        </RouterLink>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.hdr {
  position: sticky;
  top: 0;
  z-index: 50;
  /* Frosted layer: the only blur in the UI, so it reads as app chrome. */
  background: color-mix(in srgb, var(--tb-bg) 82%, transparent);
  border-bottom: 1px solid var(--tb-border);
  backdrop-filter: saturate(180%) blur(20px);
}

.hdr__inner {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 60px;
}

/* ---- brand ---- */
.hdr__brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-right: 6px;
  color: var(--tb-text);
  flex: 0 0 auto;
}

.hdr__brand:hover {
  text-decoration: none;
}

.hdr__mark {
  display: grid;
  place-items: center;
  color: var(--tb-accent);
}

.hdr__wordmark {
  font-size: var(--tb-text-base);
  font-weight: 680;
  letter-spacing: -0.02em;
}

/* ---- nav ---- */
.hdr__nav {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: 18px;
}

.hdr__link {
  padding: 6px 11px;
  border-radius: var(--tb-radius);
  font-size: var(--tb-text-sm);
  font-weight: 500;
  color: var(--tb-text-2);
  transition:
    color 0.14s ease,
    background-color 0.14s ease;
}

.hdr__link:hover {
  color: var(--tb-text);
  background: var(--tb-bg-alt);
  text-decoration: none;
}

/* Active = tinted pill, not a bordered box. */
.hdr__link.router-link-active {
  color: var(--tb-text);
  background: var(--tb-accent-soft);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tb-accent) 26%, transparent);
}

/* ---- actions ---- */
.hdr__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.hdr__lang {
  display: inline-flex;
  padding: 2px;
  border-radius: var(--tb-radius);
  border: 1px solid var(--tb-border);
  background: var(--tb-bg-alt);
}

.hdr__lang-btn {
  padding: 4px 8px;
  border: 0;
  border-radius: var(--tb-radius-sm);
  background: transparent;
  color: var(--tb-text-dim);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 560;
  cursor: pointer;
  transition:
    color 0.14s ease,
    background-color 0.14s ease;
}

.hdr__lang-btn.is-active {
  background: var(--tb-surface-2);
  color: var(--tb-text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.hdr__icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--tb-radius);
  border: 1px solid transparent;
  background: transparent;
  color: var(--tb-text-2);
  cursor: pointer;
  transition:
    color 0.14s ease,
    background-color 0.14s ease,
    border-color 0.14s ease;
}

.hdr__icon:hover {
  color: var(--tb-text);
  background: var(--tb-bg-alt);
  border-color: var(--tb-border);
  text-decoration: none;
}

.hdr__burger {
  display: none;
}

/* ---- mobile sheet ---- */
.hdr__sheet {
  display: flex;
  flex-direction: column;
  padding: 8px 24px 14px;
  border-top: 1px solid var(--tb-border);
  background: var(--tb-surface);
}

.hdr__sheet-link {
  padding: 11px 2px;
  font-size: var(--tb-text-base);
  color: var(--tb-text-2);
  border-bottom: 1px solid var(--tb-border);
}

.hdr__sheet-link:last-child {
  border-bottom: 0;
}

.hdr__sheet-link.router-link-active {
  color: var(--tb-accent-strong);
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.16s ease;
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

@media (max-width: 1000px) {
  .hdr__nav {
    display: none;
  }

  .hdr__burger {
    display: grid;
  }
}

@media (max-width: 720px) {
  .hdr__lang {
    display: none;
  }
}
</style>
