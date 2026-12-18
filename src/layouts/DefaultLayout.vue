<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { useLocale } from '@/composables/useLocale'

const { localePath } = useLocale()
</script>

<template>
  <div class="shell">
    <div class="tb-grid-bg" aria-hidden="true" />
    <div class="tb-scanlines" aria-hidden="true" />

    <a class="skip" :href="localePath('')">Skip to content</a>
    <AppHeader />

    <main id="main" class="shell__main">
      <RouterView />
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.shell__main {
  flex: 1;
}

.skip {
  position: absolute;
  left: -9999px;
  top: 0;
  padding: 8px 14px;
  background: var(--tb-accent);
  color: #05130a;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  z-index: 100;
}

.skip:focus {
  left: 8px;
  top: 8px;
}
</style>