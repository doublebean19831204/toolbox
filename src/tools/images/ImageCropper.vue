<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { canvasToBlob, downloadBlob, loadImage, readFileAsDataUrl } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

const file = ref<File | null>(null)
const sourceUrl = ref('')
const natural = ref({ width: 0, height: 0 })
const rect = ref<Rect>({ x: 0, y: 0, width: 0, height: 0 })
const ratio = ref<'free' | '1:1' | '4:3' | '16:9'>('free')
const busy = ref(false)
const error = ref('')
const previewUrl = ref('')

const RATIOS: Record<string, number | null> = { free: null, '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9 }

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  sourceUrl.value = await readFileAsDataUrl(picked)
  const image = await loadImage(sourceUrl.value)
  natural.value = { width: image.naturalWidth, height: image.naturalHeight }
  rect.value = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight }
  await render()
}

function applyRatio() {
  const value = RATIOS[ratio.value]
  if (value === null) return
  const maxWidth = natural.value.width - rect.value.x
  const maxHeight = natural.value.height - rect.value.y
  let width = Math.min(maxWidth, maxHeight * value)
  let height = width / value
  if (height > maxHeight) {
    height = maxHeight
    width = height * value
  }
  rect.value = { ...rect.value, width: Math.round(width), height: Math.round(height) }
  void render()
}

function clamp() {
  const next = { ...rect.value }
  next.width = Math.max(1, Math.min(natural.value.width, Math.round(next.width)))
  next.height = Math.max(1, Math.min(natural.value.height, Math.round(next.height)))
  next.x = Math.max(0, Math.min(natural.value.width - next.width, Math.round(next.x)))
  next.y = Math.max(0, Math.min(natural.value.height - next.height, Math.round(next.y)))
  rect.value = next
}

async function render() {
  if (!sourceUrl.value || !natural.value.width) return
  clamp()
  busy.value = true
  try {
    const image = await loadImage(sourceUrl.value)
    const canvas = document.createElement('canvas')
    canvas.width = rect.value.width
    canvas.height = rect.value.height
    canvas.getContext('2d')?.drawImage(
      image,
      rect.value.x,
      rect.value.y,
      rect.value.width,
      rect.value.height,
      0,
      0,
      rect.value.width,
      rect.value.height,
    )
    const blob = await canvasToBlob(canvas, 'image/png')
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
  downloadBlob(blob, 'cropped.png')
}

const help = {
  usage: {
    zh: '上传图片后输入裁剪区域的 X / Y / 宽 / 高（像素），或选择固定比例自动计算。右侧实时预览裁剪结果。',
    en: 'Enter the crop X / Y / width / height in pixels, or pick a fixed ratio to compute it automatically. The right side previews the crop live.',
  },
  faq: [
    {
      question: { zh: '为什么不支持鼠标拖拽裁剪框？', en: 'Why is there no drag handle?' },
      answer: {
        zh: '用数值输入可以精确到像素，也避免在移动端出现难以操作的小手柄。后续版本会补充图形化裁剪框。',
        en: 'Numeric input is pixel-exact and avoids tiny drag handles on mobile. A graphical crop box is planned.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/*" :hint="locale === 'zh' ? '最大 50 MB' : 'Up to 50 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="`${natural.width} × ${natural.height}`" class="panel">
      <div class="layout">
        <div class="controls">
          <label class="field">
            <span class="tb-label">{{ locale === 'zh' ? '固定比例' : 'Aspect ratio' }}</span>
            <select v-model="ratio" class="tb-select" @change="applyRatio">
              <option value="free">{{ locale === 'zh' ? '自由' : 'Free' }}</option>
              <option value="1:1">1 : 1</option>
              <option value="4:3">4 : 3</option>
              <option value="16:9">16 : 9</option>
            </select>
          </label>

          <div class="grid4">
            <label v-for="field in (['x', 'y', 'width', 'height'] as const)" :key="field" class="field">
              <span class="tb-label">{{ field }}</span>
              <input v-model.number="rect[field]" class="tb-input" type="number" min="0" @change="render" />
            </label>
          </div>

          <p class="meta">{{ rect.width }} × {{ rect.height }} px</p>

          <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !previewUrl" @click="download">
            {{ busy ? t('common.loading') : t('common.download') }}
          </button>
        </div>

        <div class="preview">
          <div class="preview__frame">
            <img v-if="sourceUrl" :src="sourceUrl" alt="source" />
            <div
              class="preview__box"
              :style="{
                left: `${(rect.x / natural.width) * 100}%`,
                top: `${(rect.y / natural.height) * 100}%`,
                width: `${(rect.width / natural.width) * 100}%`,
                height: `${(rect.height / natural.height) * 100}%`,
              }"
            />
          </div>
          <figure class="preview__result">
            <img v-if="previewUrl" :src="previewUrl" alt="cropped" />
                      <figcaption>{{ rect.width }} × {{ rect.height }} px</figcaption>
          </figure>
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
  grid-template-columns: 260px 1fr;
  gap: 16px;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field {
  display: block;
}

.grid4 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.meta {
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-cyan);
}

.preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview__frame {
  position: relative;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  background: var(--tb-input);
}

.preview__frame img {
  display: block;
  width: 100%;
  height: auto;
}

.preview__box {
  position: absolute;
  border: 1px solid var(--tb-accent);
  background: rgba(57, 255, 136, 0.12);
  box-shadow: 0 0 0 9999px rgba(4, 7, 11, 0.55);
  pointer-events: none;
}

.preview__result {
  margin: 0;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
}

.preview__result img {
  display: block;
  max-width: 100%;
  max-height: 180px;
  margin: 0 auto;
}

.preview__result figcaption {
  padding: 5px 9px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>