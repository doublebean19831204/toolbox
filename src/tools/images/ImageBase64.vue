<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { dataUrlPayload, downloadBlob, formatBytes, readFileAsDataUrl } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const mode = ref<'encode' | 'decode'>('encode')
const file = ref<File | null>(null)
const dataUrl = ref('')
const pasted = ref('')
const error = ref('')

const payload = computed(() => dataUrlPayload(dataUrl.value))
const mime = computed(() => /^data:([^;]+);/.exec(dataUrl.value)?.[1] ?? 'unknown')
const decodedPreview = computed(() => (pasted.value.startsWith('data:') ? pasted.value : ''))

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  if (picked.size > 5 * 1024 * 1024) {
    error.value = props.locale === 'zh' ? '图片超过 5 MB，Base64 体积会过大' : 'Image exceeds 5 MB; the Base64 payload would be too large'
    return
  }
  error.value = ''
  file.value = picked
  dataUrl.value = await readFileAsDataUrl(picked)
}

function downloadImage() {
  const source = decodedPreview.value
  if (!source) return
  const [, mimeType = 'image/png', data = ''] = /^data:([^;]+);base64,(.*)$/.exec(source) ?? []
  try {
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0))
    downloadBlob(new Blob([bytes as unknown as BlobPart], { type: mimeType }), `decoded.${mimeType.split('/')[1] ?? 'png'}`)
  } catch {
    error.value = props.locale === 'zh' ? 'Base64 数据无法解码' : 'The Base64 payload could not be decoded'
  }
}

const help = {
  usage: {
    zh: '编码模式把图片转成可直接嵌入 HTML/CSS 的 Data URL；解码模式把贴进来的 Base64 或 Data URL 还原为图片预览与下载。',
    en: 'Encode turns an image into a Data URL ready for HTML/CSS. Decode restores a pasted Base64 string or Data URL into a preview and downloadable file.',
  },
  faq: [
    {
      question: { zh: '为什么限制 5 MB？', en: 'Why the 5 MB limit?' },
      answer: {
        zh: 'Base64 会让体积放大约 33%，再叠加在一个 DOM 字符串里，过大会让页面明显卡顿。',
        en: 'Base64 inflates size by ~33% and lives in a DOM string; larger payloads visibly freeze the page.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <div class="tabs">
      <button type="button" :class="{ 'is-active': mode === 'encode' }" @click="mode = 'encode'">
        {{ locale === 'zh' ? '图片 → Base64' : 'Image → Base64' }}
      </button>
      <button type="button" :class="{ 'is-active': mode === 'decode' }" @click="mode = 'decode'">
        {{ locale === 'zh' ? 'Base64 → 图片' : 'Base64 → Image' }}
      </button>
    </div>

    <template v-if="mode === 'encode'">
      <FileDropzone accept="image/*" :hint="locale === 'zh' ? '小于 5 MB' : 'Under 5 MB'" @files="onFiles" @error="error = $event" />

      <p v-if="error" class="tb-error err">{{ error }}</p>

      <TerminalPanel v-if="dataUrl" :title="`${mime} · ${formatBytes(payload.length)}`" class="panel">
        <template #actions>
          <CopyButton :text="dataUrl" small />
        </template>
        <div class="stack">
          <img :src="dataUrl" alt="preview" class="thumb" />
          <textarea class="tb-textarea" rows="8" readonly :value="dataUrl" aria-label="base64" />
        </div>
      </TerminalPanel>
    </template>

    <template v-else>
      <TerminalPanel :title="locale === 'zh' ? 'Base64 / Data URL' : 'Base64 / Data URL'">
        <textarea v-model="pasted" class="tb-textarea" rows="8" placeholder="data:image/png;base64,..." spellcheck="false" />
        <div class="actions">
          <button type="button" class="tb-btn tb-btn--primary" :disabled="!decodedPreview" @click="downloadImage">
            {{ t('common.download') }}
          </button>
        </div>
      </TerminalPanel>

      <p v-if="error" class="tb-error err">{{ error }}</p>

      <TerminalPanel v-if="decodedPreview" :title="locale === 'zh' ? '预览' : 'Preview'" class="panel">
        <img :src="decodedPreview" alt="decoded" class="thumb" />
      </TerminalPanel>
    </template>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.tabs {
  display: inline-flex;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  margin-bottom: 14px;
}

.tabs button {
  padding: 7px 13px;
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  font-family: var(--tb-font-mono);
  font-size: 12px;
  cursor: pointer;
}

.tabs button.is-active {
  background: rgba(57, 255, 136, 0.12);
  color: var(--tb-accent);
}

.panel {
  margin-top: 14px;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.thumb {
  max-width: 100%;
  max-height: 260px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
}

.err {
  margin-top: 12px;
}

.actions {
  margin-top: 10px;
}
</style>