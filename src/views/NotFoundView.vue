<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { useLocale } from '@/composables/useLocale'

const { t } = useI18n()
const { locale, localePath } = useLocale()

useSeoHead({
  title: t('notFound.title'),
  description: t('notFound.hint'),
  locale: locale.value,
  path: '404',
  noindex: true,
})
</script>

<template>
  <div class="tb-container tb-page notfound">
    <p class="notfound__code">404</p>
    <h1>{{ t('notFound.title') }}</h1>
    <p class="notfound__hint">{{ t('notFound.hint') }}</p>
    <RouterLink :to="localePath('')" class="tb-btn tb-btn--primary">{{ t('notFound.back') }}</RouterLink>
  </div>
</template>

<style scoped>
.notfound {
  padding-block: 80px;
  text-align: center;
}

.notfound__code {
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 64px;
  line-height: 1;
  color: var(--tb-accent);
  opacity: 0.35;
}

.notfound h1 {
  margin: 10px 0 8px;
  font-family: var(--tb-font-mono);
  font-size: 22px;
  color: var(--tb-text);
}

.notfound__hint {
  margin: 0 0 22px;
  font-size: 13px;
  color: var(--tb-text-dim);
}
</style>