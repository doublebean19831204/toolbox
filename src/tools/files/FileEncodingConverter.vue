<script setup lang="ts">
import { ref } from 'vue'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob } from '@/core/file'
import { decodeText, detectEncoding, encodeText, type TextEncoding } from '@/core/encodingDetect'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const file = ref<File | null>(null)
const detected = ref<{ encoding: TextEncoding; confidence: number } | null>(null)
const target = ref<TextEncoding>('utf-8')
const withBom = ref(false)
const preview = ref('')
const error = ref('')

const ENCODINGS: TextEncoding[] = ['utf-8', 'utf-8-bom', 'utf-16le', 'utf-16be']

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  preview.value = ''

  const bytes = new Uint8Array(await picked.arrayBuffer())
  const guess = detectEncoding(bytes)
  detected.value = guess

  if (guess.confidence < 0.5) {
    error.value =
      props.locale === 'zh'
        ? '无法可靠识别编码：内容不是合法 UTF-8，可能是 GBK/Shift-JIS 等编码。本工具不做猜测，请先确认源编码。'
        : 'Encoding could not be detected reliably: the bytes are not valid UTF-8 and may be GBK/Shift-JIS. This tool does not guess.'
    return
  }

  preview.value = decodeText(bytes, guess.encoding).slice(0, 2000)
  target.value = guess.encoding === 'utf-8-bom' ? 'utf-8' : guess.encoding
}

async function convert() {
  if (!file.value || !detected.value) return
  if (detected.value.confidence < 0.5) return

  const bytes = new Uint8Array(await file.value.arrayBuffer())
  const text = decodeText(bytes, detected.value.encoding)
  const output = encodeText(text, target.value, withBom.value)
  const base = file.value.name.replace(/\.[^.]+$/, '')
  downloadBlob(new Blob([output as unknown as BlobPart], { type: 'text/plain' }), `${base}.${target.value}.txt`)
}

const help = {
  usage: {
    zh: '工具先检测 BOM 并尝试严格 UTF-8 解码。若内容不是合法 UTF-8，会明确报错而不是输出乱码结果。转换时按目标编码重新写出文件。',
    en: 'The tool checks for a BOM and then attempts a strict UTF-8 decode. If the bytes are not valid UTF-8 it reports an error rather than producing mojibake. Conversion re-encodes the text into the target encoding.',
  },
  faq: [
    {
      question: { zh: '能识别 GBK 吗？', en: 'Can it detect GBK?' },
      answer: {
        zh: '不能可靠识别。浏览器没有内置 GBK 统计检测，强行猜测会产生乱码，因此本工具只支持 UTF 系列。',
        en: 'Not reliably. Browsers have no statistical GBK detector, so guessing would corrupt the file. Only UTF encodings are supported.',
      },
    },
    {
      question: { zh: 'BOM 有什么影响？', en: 'Does the BOM matter?' },
      answer: {
        zh: 'Excel 等软件依赖 BOM 判断 UTF-8；而 JSON 解析器通常不接受 BOM。转换时可按需选择。',
        en: 'Tools like Excel rely on the BOM to detect UTF-8, while JSON parsers usually reject it. Choose per use case.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept=".txt,.md,.json,.csv,.log,.xml,.yml,.yaml,text/*" :hint="locale === 'zh' ? '文本文件，最大 5 MB' : 'Text file, up to 5 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="file.name" class="panel">
      <div class="options">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '检测结果' : 'Detected' }}</span>
          <input class="tb-input" :value="detected ? `${detected.encoding} (${Math.round(detected.confidence * 100)}%)` : '—'" readonly />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '转换为' : 'Convert to' }}</span>
          <select v-model="target" class="tb-select">
            <option v-for="encoding in ENCODINGS" :key="encoding" :value="encoding">{{ encoding }}</option>
          </select>
        </label>
        <label class="tb-checkbox bom"><input v-model="withBom" type="checkbox" />{{ locale === 'zh' ? '写入 BOM' : 'Write BOM' }}</label>
      </div>

      <pre v-if="preview" class="preview">{{ preview }}</pre>

      <button type="button" class="tb-btn tb-btn--primary" :disabled="!detected || detected.confidence < 0.5" @click="convert">
        {{ locale === 'zh' ? '转换并下载' : 'Convert & download' }}
      </button>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.err {
  margin-top: 12px;
}

.panel {
  margin-top: 14px;
}

.options {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 12px;
  align-items: end;
  margin-bottom: 14px;
}

.field {
  display: block;
}

.bom {
  padding-bottom: 8px;
}

.preview {
  max-height: 220px;
  overflow: auto;
  margin: 0 0 14px;
  padding: 10px 12px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
  font-size: 12px;
  color: var(--tb-text-dim);
  white-space: pre-wrap;
  word-break: break-word;
}

@media (max-width: 720px) {
  .options {
    grid-template-columns: 1fr;
  }
}
</style>