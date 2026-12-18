<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Locale } from '@/types'

const props = withDefaults(
  defineProps<{ locale: Locale; usage: Record<Locale, string>; faq: Array<{ question: Record<Locale, string>; answer: Record<Locale, string> }> }>(),
  {},
)

const { t } = useI18n()
const items = computed(() => props.faq)
</script>

<template>
  <div class="help tb-prose">
    <section>
      <h2>{{ t('tool.usage') }}</h2>
      <p>{{ usage[locale] }}</p>
    </section>

    <section v-if="items.length">
      <h2>{{ t('tool.faq') }}</h2>
      <details v-for="(item, index) in items" :key="index" class="help__item">
        <summary>{{ item.question[locale] }}</summary>
        <p>{{ item.answer[locale] }}</p>
      </details>
    </section>
  </div>
</template>

<style scoped>
.help {
  margin-top: 26px;
  padding-top: 4px;
  border-top: 1px solid var(--tb-border);
}

.help__item {
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-surface);
  padding: 10px 12px;
  margin-bottom: 8px;
}

.help__item summary {
  cursor: pointer;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--tb-text);
  font-family: var(--tb-font-sans);
  list-style-position: inside;
}

.help__item summary:hover {
  color: var(--tb-cyan);
}

.help__item p {
  margin: 8px 0 0;
}
</style>