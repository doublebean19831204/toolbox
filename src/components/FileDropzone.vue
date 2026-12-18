<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FileUp } from '@lucide/vue'

const props = withDefaults(
  defineProps<{ accept?: string; multiple?: boolean; hint?: string; maxMb?: number }>(),
  { accept: '', multiple: false, hint: '', maxMb: 50 },
)

const emit = defineEmits<{ files: [File[]]; error: [string] }>()
const { t } = useI18n()
const dragging = ref(false)
const inputEl = ref<HTMLInputElement | null>(null)

function pick() {
  inputEl.value?.click()
}

function handle(files: FileList | null) {
  if (!files?.length) return
  const list = Array.from(files)
  const limit = props.maxMb * 1024 * 1024
  const oversized = list.find((file) => file.size > limit)
  if (oversized) {
    emit('error', `${oversized.name}: > ${props.maxMb} MB`)
    return
  }
  emit('files', props.multiple ? list : list.slice(0, 1))
}

function onDrop(event: DragEvent) {
  dragging.value = false
  handle(event.dataTransfer?.files ?? null)
}
</script>

<template>
  <div>
    <div
      class="drop"
      :class="{ 'is-dragging': dragging }"
      role="button"
      tabindex="0"
      @click="pick"
      @keydown.enter.prevent="pick"
      @keydown.space.prevent="pick"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <FileUp :size="22" aria-hidden="true" />
      <p class="drop__text">{{ t('common.dropFile') }}</p>
      <p v-if="hint" class="drop__hint">{{ hint }}</p>
      <input
        ref="inputEl"
        class="drop__input"
        type="file"
        :accept="accept"
        :multiple="multiple"
        @change="handle(($event.target as HTMLInputElement).files)"
      />
    </div>
    <slot name="below" />
  </div>
</template>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 26px 16px;
  border: 1px dashed var(--tb-border-strong);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-input);
  color: var(--tb-text-dim);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.drop:hover,
.drop.is-dragging {
  border-color: var(--tb-accent);
  background: rgba(57, 255, 136, 0.06);
}

.drop__text {
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
}

.drop__hint {
  margin: 0;
  font-size: 11.5px;
  color: var(--tb-text-dim);
  opacity: 0.85;
}

.drop__input {
  display: none;
}
</style>