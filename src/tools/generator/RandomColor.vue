<script setup lang="ts">
import { ref } from 'vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { randomColor, rgbToHex, rgbToHsl, isLightColor, type RgbColor } from '@/core/random'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const colors = ref<RgbColor[]>([])
const error = ref('')

function generate(count = 5) {
  colors.value = Array.from({ length: count }, randomColor)
  error.value = ''
}

generate()

const hex = (color: RgbColor) => rgbToHex(color)
const hsl = (color: RgbColor) => {
  const value = rgbToHsl(color)
  return `hsl(${value.h}, ${value.s}%, ${value.l}%)`
}
const rgb = (color: RgbColor) => `rgb(${color.r}, ${color.g}, ${color.b})`
const textColor = (color: RgbColor) => (isLightColor(color) ? '#10161d' : '#f2f7fb')

const paletteText = () => colors.value.map((color) => hex(color)).join('\n')

const help = {
  usage: {
    zh: '生成随机颜色并同时给出 HEX、RGB 与 HSL 表示。点击任意格式即可复制。多数颜色是低对比度或高饱和的，用作设计参考时请自行评估可读性。',
    en: 'Generates random colours with HEX, RGB and HSL representations. Click any value to copy. Many random colours lack contrast or are oversaturated — judge readability yourself.',
  },
  faq: [
    {
      question: { zh: '这是设计用的调色板吗？', en: 'Is this a design palette?' },
      answer: {
        zh: '不是。完全随机的颜色通常不协调。需要配色请先确定主色，再用 HSL 调整明度与饱和度。',
        en: 'No. Purely random colours rarely harmonize. Pick a base hue, then vary lightness and saturation in HSL.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '随机颜色' : 'Random colours'">
      <template #actions>
        <CopyButton :text="paletteText()" small />
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="generate(5)">
          {{ locale === 'zh' ? '重新生成' : 'Regenerate' }}
        </button>
      </template>

      <p v-if="error" class="tb-error">{{ error }}</p>

      <div class="swatches">
        <div
          v-for="(color, index) in colors"
          :key="index"
          class="swatch"
          :style="{ background: hex(color), color: textColor(color) }"
        >
          <span class="swatch__hex">{{ hex(color) }}</span>
          <span class="swatch__meta">{{ rgb(color) }}</span>
          <span class="swatch__meta">{{ hsl(color) }}</span>
        </div>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}

.swatch {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 14px 12px;
  border-radius: var(--tb-radius);
  border: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  min-height: 92px;
  justify-content: flex-end;
}

.swatch__hex {
  font-size: 14px;
  font-weight: 600;
}

.swatch__meta {
  font-size: 10.5px;
  opacity: 0.82;
}
</style>