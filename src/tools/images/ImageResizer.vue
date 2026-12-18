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
const sourceUrl = ref('')
const natural = ref({ width: 0, height: 0 })
const width = ref(0)
const height = ref(0)
const lockRatio = ref(true)
const format = ref<'image/png' | 'image/jpeg' | 'image/webp'>('image/png')
const previewUrl = ref('')
const outputSize = ref(0)
const busy = ref(false)
const error = ref('')

const ratio = () => (natural.value.width ? natural.value.width / natural.value.height : 1)

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  sourceUrl.value = await readFileAsDataUrl(picked)
  const image = await loadImage(sourceUrl.value)
  natural.value = { width: image.naturalWidth, height: image.naturalHeight }
  width.value = image.naturalWidth
  height.value = image.naturalHeight
  await render()
}

function onWidthChange() {
  if (lockRatio.value) height.value = Math.round(width.value / ratio())
  void render()
}

function onHeightChange() {
  if (lockRatio.value) width.value = Math.round(height.value * ratio())
  void render()
}

function syncFormat() {
  // Preserve transparency by defaulting PNG output for PNG sources.
  if (file.value?.type === 'image/png') format.value = 'image/png'
  else if (file.value?.type === 'image/webp') format.value = 'image/webp'
  else format.value = 'image/jpeg'
  void render()
}

async function render() {
  if (!sourceUrl.value || width.value < 1 || height.value < 1) return
  busy.value = true
  try {
    const image = await loadImage(sourceUrl.value)
    const canvas = document.createElement('canvas')
    canvas.width = width.value
    canvas.height = height.value
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context is unavailable')
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, width.value, height.value)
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
  const extension = format.value.split('/')[1].replace('jpeg', 'jpg')
  downloadBlob(blob, `resized-${width.value}x${height.value}.${extension}`)
}

const help = {
  usage: {
    zh: '修改宽度或高度即可缩放。锁定比例时另一个边会自动跟随。输出格式支持 PNG、JPEG、WebP，并显示生成后的大小。',
    en: 'Change width or height to resize; with the ratio locked the other edge follows. Output supports PNG, JPEG and WebP with the resulting size shown.',
  },
  faq: [
    {
      question: { zh: '放大会模糊吗？', en: 'Does upscaling blur the image?' },
      answer: {
        zh: '会。浏览器使用双线性重采样，放大后细节不会凭空出现。需要高质量放大的场景建议使用专业工具。',
        en: 'Yes. Browsers resample bilinearly, so detail cannot be invented. Use a dedicated tool when quality matters.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/*" :hint="locale === 'zh' ? '最大 50 MB' : 'Up to 50 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="`${natural.width} × ${natural.height} → ${width} × ${height}`" class="panel">
      <div class="layout">
        <div class="controls">
          <label class="field">
            <span class="tb-label">{{ locale === 'zh' ? '宽度 (px)' : 'Width (px)' }}</span>
            <input v-model.number="width" class="tb-input" type="number" min="1" max="12000" @change="onWidthChange" />
          </label>
          <label class="field">
            <span class="tb-label">{{ locale === 'zh' ? '高度 (px)' : 'Height (px)' }}</span>
            <input v-model.number="height" class="tb-input" type="number" min="1" max="12000" @change="onHeightChange" />
          </label>
          <label class="tb-checkbox">
            <input v-model="lockRatio" type="checkbox" />{{ locale === 'zh' ? '保持比例' : 'Keep ratio' }}
          </label>
          <label class="field">
            <span class="tb-label">{{ locale === 'zh' ? '输出格式' : 'Output format' }}</span>
            <select v-model="format" class="tb-select" @change="syncFormat">
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP</option>
            </select>
          </label>
          <p class="meta">{{ formatBytes(outputSize) }}</p>
          <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !previewUrl" @click="download">
            {{ busy ? t('common.loading') : t('common.download') }}
          </button>
        </div>

        <div class="preview">
          <img v-if="previewUrl" :src="previewUrl" alt="resized" />
        </div>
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

.layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 16px;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.field {
  display: block;
}

.meta {
  margin: 0;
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
  max-height: 320px;
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>