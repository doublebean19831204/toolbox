<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { countByStatus, categories } from '@/data/tools'

const { t } = useI18n()
const settings = useSettingsStore()
const counts = countByStatus()
</script>

<template>
  <footer class="ftr">
    <div class="tb-container ftr__inner">
      <div class="ftr__brand">
        <RouterLink :to="`/${settings.locale}/`" class="ftr__logo">
          <span class="ftr__mark" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
              <rect x="1" y="1" width="8" height="8" rx="2" fill="currentColor" />
              <rect x="11" y="1" width="8" height="8" rx="2" fill="currentColor" opacity=".38" />
              <rect x="1" y="11" width="8" height="8" rx="2" fill="currentColor" opacity=".38" />
              <rect x="11" y="11" width="8" height="8" rx="2" fill="currentColor" />
            </svg>
          </span>
          {{ t('brand.name') }}
        </RouterLink>
        <p class="ftr__note">{{ t('footer.builtWith') }}</p>
        <p class="ftr__stat">
          {{ counts.available }} / {{ counts.available + counts.planned + counts.disabled }}
          {{ settings.locale === 'zh' ? '款工具已上线' : 'tools available' }}
        </p>
      </div>

      <nav class="ftr__col">
        <h2>{{ t('footer.product') }}</h2>
        <RouterLink :to="`/${settings.locale}/tools/`">{{ t('nav.tools') }}</RouterLink>
        <RouterLink :to="`/${settings.locale}/favorites/`">{{ t('nav.favorites') }}</RouterLink>
        <RouterLink :to="`/${settings.locale}/recent/`">{{ t('nav.recent') }}</RouterLink>
        <RouterLink :to="`/${settings.locale}/settings/`">{{ t('nav.settings') }}</RouterLink>
      </nav>

      <nav class="ftr__col">
        <h2>{{ t('footer.resources') }}</h2>
        <RouterLink
          v-for="category in categories"
          :key="category.id"
          :to="`/${settings.locale}/tools/${category.id}/`"
        >
          {{ category.name[settings.locale] }}
        </RouterLink>
      </nav>

      <nav class="ftr__col">
        <h2>{{ t('footer.legal') }}</h2>
        <RouterLink :to="`/${settings.locale}/about/`">{{ t('nav.about') }}</RouterLink>
        <RouterLink :to="`/${settings.locale}/privacy/`">{{ t('footer.privacy') }}</RouterLink>
        <RouterLink :to="`/${settings.locale}/terms/`">{{ t('footer.terms') }}</RouterLink>
      </nav>
    </div>

    <div class="tb-container ftr__bottom">
      <span>© {{ new Date().getFullYear() }} {{ t('brand.name') }}</span>
      <span class="ftr__loc">{{ settings.locale === 'zh' ? '本地运行 · 不上传数据' : 'Local-first · Nothing uploaded' }}</span>
    </div>
  </footer>
</template>

<style scoped>
.ftr {
  margin-top: 96px;
  border-top: 1px solid var(--tb-border);
  background: var(--tb-bg-alt);
}

.ftr__inner {
  display: grid;
  grid-template-columns: 1.7fr repeat(3, 1fr);
  gap: 40px;
  padding-block: 48px 40px;
}

/* ---- brand column ---- */
.ftr__logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--tb-text);
  font-size: var(--tb-text-base);
  font-weight: 680;
  letter-spacing: -0.02em;
}

.ftr__logo:hover {
  text-decoration: none;
}

.ftr__mark {
  display: grid;
  place-items: center;
  color: var(--tb-accent);
}

.ftr__note,
.ftr__stat {
  margin-top: 10px;
  color: var(--tb-text-dim);
  font-size: var(--tb-text-xs);
  line-height: 1.6;
}

/* ---- link columns ---- */
.ftr__col {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.ftr__col h2 {
  margin: 0 0 4px;
  color: var(--tb-text-dim);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ftr__col a {
  color: var(--tb-text-2);
  font-size: var(--tb-text-sm);
  transition: color 0.14s ease;
}

.ftr__col a:hover {
  color: var(--tb-text);
  text-decoration: none;
}

/* ---- bottom bar ---- */
.ftr__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-block: 18px;
  border-top: 1px solid var(--tb-border);
  color: var(--tb-text-dim);
  font-size: var(--tb-text-xs);
}

.ftr__loc {
  color: var(--tb-text-dim);
}

@media (max-width: 900px) {
  .ftr__inner {
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding-block: 40px 32px;
  }
}

@media (max-width: 520px) {
  .ftr {
    margin-top: 64px;
  }

  .ftr__inner {
    grid-template-columns: 1fr;
  }

  .ftr__bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
}
</style>