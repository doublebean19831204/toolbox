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

const file = ref<File | null>(null)
const originalUrl = ref('')
const compressedUrl = ref('')
const quality = ref(0.75)
const format = ref<'image/jpeg' | 'image/webp' | 'image/png'>('image/jpeg')
const originalSize = ref(0)
const compressedSize = ref(0)
const imageEl = ref<HTMLImageElement | null>(null)
const busy = ref(false)
const error = ref('')

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  originalSize.value = picked.size
  originalUrl.value = await readFileAsDataUrl(picked)
  imageEl.value = await loadImage(originalUrl.value)
  format.value = picked.type === 'image/png' ? 'image/png' : 'image/jpeg'
  await compress()
}

async function compress() {
  if (!imageEl.value) return
  busy.value = true
  error.value = ''
  try {
    const canvas = document.createElement('canvas')
    canvas.width = imageEl.value.naturalWidth
    canvas.height = imageEl.value.naturalHeight
    canvas.getContext('2d')?.drawImage(imageEl.value, 0, 0)
    // PNG ignores the quality argument by design, which is worth surfacing.
    const blob = await canvasToBlob(canvas, format.value, format.value === 'image/png' ? undefined : quality.value)
    compressedSize.value = blob.size
    if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value)
    compressedUrl.value = URL.createObjectURL(blob)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

async function download() {
  if (!compressedUrl.value) return
  const response = await fetch(compressedUrl.value)
  const blob = await response.blob()
  const extension = format.value.split('/')[1].replace('jpeg', 'jpg')
  downloadBlob(blob, `compressed.${extension}`)
}

const saved = () => {
  if (!originalSize.value || !compressedSize.value) return 0
  return Math.round(((originalSize.value - compressedSize.value) / originalSize.value) * 100)
}

const help = {
  usage: {
    zh: '上传后自动按当前质量压缩，拖动质量滑块或切换输出格式会立即重新编码。原图与压缩图并列预览，并显示体积变化。',
    en: 'The image is compressed automatically; moving the quality slider or switching format re-encodes immediately. Original and compressed previews sit side by side with a size comparison.',
  },
  faq: [
    {
      question: { zh: '为什么选择 PNG 时质量滑块无效？', en: 'Why does the quality slider do nothing for PNG?' },
      answer: {
        zh: 'PNG 是无损格式，没有质量参数。要减小体积请改用 WebP 或 JPEG。',
        en: 'PNG is lossless and has no quality parameter. Switch to WebP or JPEG to reduce size.',
      },
    },
    {
      question: { zh: '压缩会改变尺寸吗？', en: 'Does compression resize the image?' },
      answer: {
        zh: '不会。像素尺寸保持原样，只调整编码质量。如需改尺寸请使用「图片尺寸调整」。',
        en: 'No. Pixel dimensions are untouched; only encoding quality changes. Use the Image Resizer for dimensions.',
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
      <div class="options">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '输出格式' : 'Output format' }}</span>
          <select v-model="format" class="tb-select" @change="compress">
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
            <option value="image/png">PNG</option>
          </select>
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '质量' : 'Quality' }} · {{ quality.toFixed(2) }}</span>
          <input
            v-model.number="quality"
            class="range"
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            :disabled="format === 'image/png'"
            @change="compress"
          />
        </label>
      </div>

      <div class="compare">
        <figure>
          <img :src="originalUrl" alt="original" />
          <figcaption>{{ formatBytes(originalSize) }}</figcaption>
        </figure>
        <figure>
          <img v-if="compressedUrl" :src="compressedUrl" alt="compressed" />
          <figcaption>{{ formatBytes(compressedSize) }} <span class="saved">-{{ saved() }}%</span></figcaption>
        </figure>
      </div>

      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !compressedUrl" @click="download">
        {{ busy ? t('common.loading') : t('common.download') }}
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
  grid-template-columns: 200px 1fr;
  gap: 14px;
  margin-bottom: 14px;
}

.field {
  display: block;
}

.range {
  width: 100%;
  accent-color: var(--tb-accent);
}

.compare {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 14px;
}

.compare figure {
  margin: 0;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  background:
    repeating-conic-gradient(var(--tb-bg-alt) 0% 25%, var(--tb-input) 0% 50%) 50% / 16px 16px;
}

.compare img {
  display: block;
  width: 100%;
  height: 220px;
  object-fit: contain;
}

.compare figcaption {
  display: flex;
  justify-content: space-between;
  padding: 6px 9px;
  background: var(--tb-bg-alt);
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

.saved {
  color: var(--tb-accent);
}

@media (max-width: 720px) {
  .options,
  .compare {
    grid-template-columns: 1fr;
  }
}
</style>