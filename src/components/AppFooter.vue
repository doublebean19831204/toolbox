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
        <div class="ftr__logo">
          <span class="ftr__mark">▚</span> {{ t('brand.name') }}
        </div>
        <p class="ftr__tag">{{ t('brand.tagline') }}</p>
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
        <RouterLink v-for="category in categories" :key="category.id" :to="`/${settings.locale}/tools/${category.id}/`">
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
      <span class="ftr__mono">TOOLS WITHOUT LIMITS.</span>
    </div>
  </footer>
</template>

<style scoped>
.ftr {
  margin-top: 64px;
  border-top: 1px solid var(--tb-border);
  background: var(--tb-bg-alt);
}

.ftr__inner {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr 1fr;
  gap: 28px;
  padding-block: 36px 28px;
}

.ftr__logo {
  font-family: var(--tb-font-mono);
  font-size: 15px;
  font-weight: 700;
  color: var(--tb-text);
}

.ftr__mark {
  color: var(--tb-accent);
}

.ftr__tag {
  margin: 6px 0 10px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--tb-accent);
}

.ftr__note,
.ftr__stat {
  margin: 4px 0;
  font-size: 12px;
  color: var(--tb-text-dim);
}

.ftr__col {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ftr__col h2 {
  margin: 0 0 4px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--tb-text-dim);
}

.ftr__col a {
  font-size: 12.5px;
  color: var(--tb-text-dim);
}

.ftr__col a:hover {
  color: var(--tb-cyan);
  text-decoration: none;
}

.ftr__bottom {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-block: 14px;
  border-top: 1px solid var(--tb-border);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.ftr__mono {
  font-family: var(--tb-font-mono);
  letter-spacing: 0.12em;
}

@media (max-width: 860px) {
  .ftr__inner {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 520px) {
  .ftr__inner {
    grid-template-columns: 1fr;
  }
}
</style>