<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { useCopy } from '@/composables/useClipboard'
import { loadImage, readFileAsDataUrl } from '@/core/file'
import { extractPalette, type PaletteColor } from '@/core/palette'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()
const { copy } = useCopy()

const file = ref<File | null>(null)
const preview = ref('')
const palette = ref<PaletteColor[]>([])
const error = ref('')
const copiedHex = ref('')

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  palette.value = []
  preview.value = await readFileAsDataUrl(picked)

  try {
    const image = await loadImage(preview.value)
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Canvas 2D context is unavailable')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    palette.value = extractPalette(context.getImageData(0, 0, canvas.width, canvas.height).data, 8)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

async function copyColor(color: PaletteColor) {
  await copy(color.hex)
  copiedHex.value = color.hex
  setTimeout(() => {
    if (copiedHex.value === color.hex) copiedHex.value = ''
  }, 1500)
}

const help = {
  usage: {
    zh: '上传图片后会在缩略图上做颜色量化，输出出现频率最高的 8 种颜色及 HEX / RGB 值。点击色块即可复制 HEX。',
    en: 'The image is quantized on a downscaled canvas to surface the 8 most frequent colours with HEX and RGB. Click a swatch to copy its HEX.',
  },
  faq: [
    {
      question: { zh: '为什么结果与肉眼印象不同？', en: 'Why does the result differ from what I see?' },
      answer: {
        zh: '主色提取按面积统计，大面积背景会占据主导。想突出主体可先裁剪再提取。',
        en: 'Extraction counts area, so large backgrounds dominate. Crop first if you want the subject to lead.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/*" :hint="locale === 'zh' ? '最大 50 MB' : 'Up to 50 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="file.name" class="panel">
      <div class="layout">
        <img :src="preview" alt="preview" class="thumb" />

        <div class="swatches">
          <button
            v-for="color in palette"
            :key="color.hex"
            type="button"
            class="swatch"
            :title="`${color.hex} · rgb(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`"
            @click="copyColor(color)"
          >
            <span class="swatch__chip" :style="{ background: color.hex }" />
            <span class="swatch__meta">
              <code>{{ color.hex }}</code>
              <em>{{ color.rgb.r }}, {{ color.rgb.g }}, {{ color.rgb.b }}</em>
            </span>
            <span v-if="copiedHex === color.hex" class="swatch__copied">{{ t('common.copied') }}</span>
          </button>
          <p v-if="!palette.length && !error" class="tb-hint">{{ t('common.loading') }}</p>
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

.thumb {
  width: 100%;
  height: auto;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
}

.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
  align-content: start;
}

.swatch {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  color: var(--tb-text);
  cursor: pointer;
  text-align: left;
  position: relative;
}

.swatch:hover {
  border-color: var(--tb-cyan);
}

.swatch__chip {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.swatch__meta {
  display: flex;
  flex-direction: column;
  font-family: var(--tb-font-mono);
  font-size: 11px;
}

.swatch__meta em {
  font-style: normal;
  color: var(--tb-text-dim);
}

.swatch__copied {
  position: absolute;
  right: 6px;
  top: 4px;
  font-family: var(--tb-font-mono);
  font-size: 9.5px;
  color: var(--tb-accent);
}

@media (max-width: 720px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>