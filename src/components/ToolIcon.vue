<script setup lang="ts">
import { computed } from 'vue'
import { Braces } from '@lucide/vue'
import { iconRegistry } from './icons'

const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 18 })

const icon = computed(() => iconRegistry[props.name] ?? Braces)
</script>

<template>
  <component :is="icon" :size="size" aria-hidden="true" />
</template>