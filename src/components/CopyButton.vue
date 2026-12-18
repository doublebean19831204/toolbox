<script setup lang="ts">
import { computed, ref } from 'vue'
import { Copy, Check } from '@lucide/vue'
import { useCopy } from '@/composables/useClipboard'
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{ text: string; label?: string; small?: boolean }>(), {
  label: '',
  small: false,
})

const { t } = useI18n()
const { copied, copy } = useCopy()
const busy = ref(false)

const caption = computed(() => (copied.value ? t('common.copied') : props.label || t('common.copy')))

async function onClick() {
  busy.value = true
  await copy(props.text)
  busy.value = false
}
</script>

<template>
  <button
    type="button"
    class="tb-btn"
    :class="{ 'tb-btn--sm': small, 'tb-btn--primary': copied }"
    :disabled="!text || busy"
    @click="onClick"
  >
    <Check v-if="copied" :size="14" />
    <Copy v-else :size="14" />
    <span>{{ caption }}</span>
  </button>
</template>