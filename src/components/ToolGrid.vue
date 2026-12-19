<script setup lang="ts">
import ToolCard from './ToolCard.vue'
import type { ToolDefinition } from '@/types'

defineProps<{ tools: ToolDefinition[] }>()
</script>

<template>
  <div class="tool-grid">
    <ToolCard v-for="tool in tools" :key="tool.id" :tool="tool" />
  </div>
</template>

<style scoped>
.tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  /* Cards keep their own height; without this a taller neighbour stretches
     the shorter one and its footer text drifts out of alignment. */
  align-items: start;
  gap: 14px;
}

@media (max-width: 520px) {
  .tool-grid {
    grid-template-columns: 1fr;
  }
}
</style>