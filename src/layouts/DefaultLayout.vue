<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { useLocale } from '@/composables/useLocale'

const { localePath } = useLocale()
</script>

<template>
  <div class="shell">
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
  padding: 9px 16px;
  border-radius: 0 0 var(--tb-radius) 0;
  background: var(--tb-accent);
  color: var(--tb-accent-ink);
  font-size: var(--tb-text-sm);
  font-weight: 560;
  z-index: 100;
}

.skip:focus {
  left: 0;
  top: 0;
}
</style>