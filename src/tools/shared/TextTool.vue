<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import CopyButton from '@/components/CopyButton.vue'
import { useDownload } from '@/composables/useClipboard'

/**
 * Shared shell for "input text → transform → output text" tools. Keeping the
 * markup in one place guarantees every tool has identical copy/download/clear
 * behaviour and error rendering.
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string
    inputLabel?: string
    outputLabel?: string
    placeholder?: string
    outputPlaceholder?: string
    filename?: string
    rows?: number
    error?: string
  }>(),
  {
    modelValue: '',
    inputLabel: '',
    outputLabel: '',
    placeholder: '',
    outputPlaceholder: '',
    filename: 'output.txt',
    rows: 14,
    error: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

const { t } = useI18n()
const { download } = useDownload()
const output = ref('')

const inputTitle = () => props.inputLabel || t('common.input')
const outputTitle = () => props.outputLabel || t('common.output')

function setOutput(value: string) {
  output.value = value
}

function clearAll() {
  output.value = ''
  emit('update:modelValue', '')
  emit('clear')
}

function downloadOutput() {
  download(new Blob([output.value], { type: 'text/plain;charset=utf-8' }), props.filename)
}

defineExpose({ setOutput, output, clearAll })
</script>

<template>
  <div class="tool">
    <div class="tool__grid">
      <TerminalPanel :title="inputTitle()" can-clear @clear="clearAll">
        <slot name="before-input" />
        <textarea
          class="tb-textarea"
          :value="modelValue"
          :rows="rows"
          :placeholder="placeholder"
          spellcheck="false"
          :aria-label="inputTitle()"
          @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        />
        <div class="tool__row">
          <slot name="input-actions" />
        </div>
      </TerminalPanel>

      <TerminalPanel :title="outputTitle()">
        <template #actions>
          <CopyButton v-if="output" :text="output" small />
        </template>
        <p v-if="error" class="tb-error">{{ error }}</p>
        <textarea
          v-else
          class="tb-textarea tb-textarea--out"
          :value="output"
          :rows="rows"
          readonly
          spellcheck="false"
          :placeholder="outputPlaceholder"
          :aria-label="outputTitle()"
        />
        <div class="tool__row">
          <slot name="output-actions" />
          <button v-if="output" type="button" class="tb-btn tb-btn--sm" @click="downloadOutput">
            {{ t('common.download') }}
          </button>
        </div>
      </TerminalPanel>
    </div>

    <slot name="below" />
  </div>
</template>

<style scoped>
.tool__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.tool__row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 10px;
}

.tool__row :deep(> :last-child) {
  margin-left: auto;
}

.tb-textarea--out {
  background: var(--tb-bg-alt);
}

@media (max-width: 860px) {
  .tool__grid {
    grid-template-columns: 1fr;
  }
}
</style>