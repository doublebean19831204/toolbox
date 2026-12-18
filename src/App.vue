<script setup lang="ts">
import { RouterView } from 'vue-router'
import { onMounted } from 'vue'

/**
 * `data-hydrated` is set after the app has mounted, i.e. after Vue has taken over
 * the pre-rendered markup. E2E tests wait for this before interacting: clicking
 * pre-rendered DOM earlier loses the click when hydration replaces the nodes,
 * which produced false negatives and masked real failures.
 */
onMounted(() => {
  document.documentElement.dataset.hydrated = 'true'
})
</script>

<template>
  <RouterView />
</template>