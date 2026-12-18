<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, X, Star, Clock, Settings, House } from '@lucide/vue'
import { useSettingsStore } from '@/stores/settings'
import SearchBox from './SearchBox.vue'
import ThemeToggle from './ThemeToggle.vue'
import type { Locale } from '@/types'

const { t } = useI18n()
const settings = useSettingsStore()
const mobileOpen = ref(false)

const links = computed(() => [
  { to: `/${settings.locale}/`, label: t('nav.home'), icon: House },
  { to: `/${settings.locale}/tools/`, label: t('nav.tools'), icon: null },
  { to: `/${settings.locale}/favorites/`, label: t('nav.favorites'), icon: Star },
  { to: `/${settings.locale}/recent/`, label: t('nav.recent'), icon: Clock },
])

function switchLocale(next: Locale) {
  settings.setLocale(next)
}
</script>

<template>
  <header class="hdr">
    <div class="tb-container hdr__inner">
      <RouterLink :to="`/${settings.locale}/`" class="hdr__brand" @click="mobileOpen = false">
        <span class="hdr__brand-mark">▚</span>
        <span class="hdr__brand-name">{{ t('brand.name') }}</span>
        <span class="hdr__brand-tag">/{{ settings.locale }}</span>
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
            @click="switchLocale(code)"
          >
            {{ code.toUpperCase() }}
          </button>
        </div>
        <ThemeToggle />
        <RouterLink :to="`/${settings.locale}/settings/`" class="hdr__icon-btn" :aria-label="t('nav.settings')">
          <Settings :size="15" />
        </RouterLink>
        <button
          type="button"
          class="hdr__icon-btn hdr__burger"
          :aria-label="t('nav.tools')"
          @click="mobileOpen = !mobileOpen"
        >
          <X v-if="mobileOpen" :size="16" />
          <Menu v-else :size="16" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="hdr__mobile">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="hdr__mobile-link"
        @click="mobileOpen = false"
      >
        {{ link.label }}
      </RouterLink>
      <RouterLink :to="`/${settings.locale}/settings/`" class="hdr__mobile-link" @click="mobileOpen = false">
        {{ t('nav.settings') }}
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.hdr {
  position: sticky;
  top: 0;
  z-index: 50;
  background: color-mix(in srgb, var(--tb-bg) 88%, transparent);
  border-bottom: 1px solid var(--tb-border);
  backdrop-filter: blur(10px);
}

.hdr__inner {
  display: flex;
  align-items: center;
  gap: 18px;
  height: 58px;
}

.hdr__brand {
  display: flex;
  align-items: baseline;
  gap: 7px;
  font-family: var(--tb-font-mono);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--tb-text);
}

.hdr__brand:hover {
  text-decoration: none;
}

.hdr__brand-mark {
  color: var(--tb-accent);
}

.hdr__brand-tag {
  font-size: 11px;
  color: var(--tb-text-dim);
  letter-spacing: 0.08em;
}

.hdr__nav {
  display: flex;
  gap: 4px;
  margin-left: 6px;
}

.hdr__link {
  padding: 6px 10px;
  border-radius: var(--tb-radius);
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
  color: var(--tb-text-dim);
  border: 1px solid transparent;
}

.hdr__link:hover {
  color: var(--tb-text);
  text-decoration: none;
  background: var(--tb-bg-alt);
}

.hdr__link.router-link-active {
  color: var(--tb-accent);
  border-color: rgba(57, 255, 136, 0.35);
  background: rgba(57, 255, 136, 0.08);
}

.hdr__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.hdr__lang {
  display: inline-flex;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
}

.hdr__lang-btn {
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  font-family: var(--tb-font-mono);
  font-size: 11px;
  cursor: pointer;
}

.hdr__lang-btn.is-active {
  background: rgba(0, 229, 255, 0.14);
  color: var(--tb-cyan);
}

.hdr__icon-btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 28px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  color: var(--tb-text-dim);
  cursor: pointer;
}

.hdr__icon-btn:hover {
  color: var(--tb-text);
  border-color: var(--tb-cyan);
  text-decoration: none;
}

.hdr__burger {
  display: none;
}

.hdr__mobile {
  display: none;
  flex-direction: column;
  padding: 8px 20px 14px;
  border-top: 1px solid var(--tb-border);
  background: var(--tb-bg-alt);
}

.hdr__mobile-link {
  padding: 9px 4px;
  font-family: var(--tb-font-mono);
  font-size: 13px;
  color: var(--tb-text-dim);
  border-bottom: 1px solid var(--tb-border);
}

.hdr__mobile-link:last-child {
  border-bottom: 0;
}

@media (max-width: 940px) {
  .hdr__nav {
    display: none;
  }

  .hdr__burger,
  .hdr__mobile {
    display: flex;
  }

  .hdr__mobile {
    display: flex;
  }
}

@media (max-width: 620px) {
  .hdr__lang,
  .hdr__brand-tag {
    display: none;
  }
}
</style>