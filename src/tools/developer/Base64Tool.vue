<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { encodeTextToBase64, decodeBase64ToText, bytesToBase64, isLikelyBase64 } from '@/core/encoding'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)
const fileInfo = ref('')

function encode() {
  error.value = ''
  if (!input.value) return tool.value?.setOutput('')
  tool.value?.setOutput(encodeTextToBase64(input.value))
}

function decode() {
  error.value = ''
  if (!input.value.trim()) return tool.value?.setOutput('')
  if (!isLikelyBase64(input.value)) {
    error.value = props.locale === 'zh' ? '输入不是合法的 Base64 字符串' : 'Input is not valid Base64'
    return
  }
  try {
    tool.value?.setOutput(decodeBase64ToText(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

async function onFile(event: Event) {
  error.value = ''
  fileInfo.value = ''
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    error.value = props.locale === 'zh' ? '文件超过 5 MB 限制' : 'File exceeds the 5 MB limit'
    return
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  tool.value?.setOutput(bytesToBase64(bytes))
  fileInfo.value = `${file.name} · ${file.size} bytes`
}

const size = computed(() => {
  const value = input.value.trim()
  if (!value) return ''
  const bytes = Math.ceil((value.replace(/\s+/g, '').length * 3) / 4)
  return props.locale === 'zh' ? `约 ${bytes} 字节` : `≈ ${bytes} bytes`
})

const help = {
  usage: {
    zh: '编码会把 UTF-8 文本转换成 Base64；解码会还原为 UTF-8 文本。也可以选择小文件直接转成 Base64 文本。',
    en: 'Encode converts UTF-8 text to Base64; Decode restores UTF-8 text. You can also convert a small file to Base64 directly.',
  },
  faq: [
    {
      question: { zh: '为什么解码中文会乱码？', en: 'Why does Chinese text look garbled after decoding?' },
      answer: {
        zh: '说明原始数据不是 UTF-8 编码。本工具按 UTF-8 解码，其它编码（如 GBK）请先用编码转换工具处理。',
        en: 'The source bytes are not UTF-8. This tool decodes as UTF-8; convert other encodings (e.g. GBK) first.',
      },
    },
    {
      question: { zh: '文件大小有限制吗？', en: 'Is there a file size limit?' },
      answer: {
        zh: '文件转 Base64 限制 5 MB，因为体积会膨胀约 33%，过大会影响浏览器响应。',
        en: 'File-to-Base64 is capped at 5 MB because output grows ~33% and large payloads freeze the tab.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool
      ref="tool"
      v-model="input"
      input-label="Text / Base64"
      output-label="Base64 / Text"
      placeholder="hello 你好"
      filename="base64.txt"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="encode">{{ locale === 'zh' ? '编码' : 'Encode' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="decode">{{ locale === 'zh' ? '解码' : 'Decode' }}</button>
        <label class="tb-btn tb-btn--sm file">
          {{ t('common.selectFile') }}
          <input type="file" @change="onFile" />
        </label>
      </template>
      <template #below>
        <p v-if="size || fileInfo" class="tb-hint hint">{{ fileInfo || size }}</p>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.file {
  position: relative;
  overflow: hidden;
}

.file input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.hint {
  margin: 10px 0 0;
  font-family: var(--tb-font-mono);
}
</style>