<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { canvasToBlob, downloadBlob, formatBytes, loadImage, readFileAsDataUrl } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

type TargetFormat = 'image/png' | 'image/jpeg' | 'image/webp'

const file = ref<File | null>(null)
const sourceUrl = ref('')
const format = ref<TargetFormat>('image/png')
const background = ref('#ffffff')
const previewUrl = ref('')
const outputSize = ref(0)
const busy = ref(false)
const error = ref('')

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  sourceUrl.value = await readFileAsDataUrl(picked)
  if (picked.type === 'image/jpeg') format.value = 'image/png'
  await convert()
}

async function convert() {
  if (!sourceUrl.value) return
  busy.value = true
  try {
    const image = await loadImage(sourceUrl.value)
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context is unavailable')

    // JPEG has no alpha channel: paint the chosen background first so
    // transparent PNGs don't turn black.
    if (format.value === 'image/jpeg') {
      context.fillStyle = background.value
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(image, 0, 0)
    const blob = await canvasToBlob(canvas, format.value, 0.92)
    outputSize.value = blob.size
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = URL.createObjectURL(blob)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

async function download() {
  if (!previewUrl.value) return
  const blob = await (await fetch(previewUrl.value)).blob()
  downloadBlob(blob, `converted.${format.value.split('/')[1].replace('jpeg', 'jpg')}`)
}

const help = {
  usage: {
    zh: '上传图片后选择目标格式即可转换。PNG 转 JPEG 时透明区域会填充为你选择的背景色。WebP 在所有现代浏览器可用。',
    en: 'Pick a target format to convert. Converting PNG to JPEG fills transparency with the colour you choose. WebP is available in all modern browsers.',
  },
  faq: [
    {
      question: { zh: '转换会降低质量吗？', en: 'Does conversion lose quality?' },
      answer: {
        zh: '转 PNG 与 WebP 为无损（WebP 使用 0.92 质量）。转 JPEG 属于有损压缩，可能出现轻微损失。',
        en: 'PNG is lossless and WebP is encoded at quality 0.92. JPEG is lossy and may show slight artefacts.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/*" :hint="locale === 'zh' ? 'JPG / PNG / WebP，最大 50 MB' : 'JPG / PNG / WebP, up to 50 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="file.name" class="panel">
      <div class="controls">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '目标格式' : 'Target format' }}</span>
          <select v-model="format" class="tb-select" @change="convert">
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
        <label v-if="format === 'image/jpeg'" class="field">
          <span class="tb-label">{{ locale === 'zh' ? '透明填充色' : 'Background fill' }}</span>
          <input v-model="background" class="tb-input" type="color" @change="convert" />
        </label>
        <p class="meta">{{ formatBytes(outputSize) }}</p>
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !previewUrl" @click="download">
          {{ busy ? t('common.loading') : t('common.download') }}
        </button>
      </div>

      <div class="preview">
        <img v-if="previewUrl" :src="previewUrl" alt="converted" />
      </div>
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

.controls {
  display: flex;
  align-items: end;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.field {
  display: block;
  min-width: 150px;
}

.meta {
  margin: 0 0 8px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-cyan);
}

.preview {
  display: grid;
  place-items: center;
  min-height: 200px;
  padding: 12px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background:
    repeating-conic-gradient(var(--tb-bg-alt) 0% 25%, var(--tb-input) 0% 50%) 50% / 16px 16px;
}

.preview img {
  max-width: 100%;
  max-height: 340px;
}
</style>