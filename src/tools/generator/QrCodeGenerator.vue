<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const text = ref('https://example.com')
const size = ref(320)
const level = ref<'L' | 'M' | 'Q' | 'H'>('M')
const dataUrl = ref('')
const error = ref('')

async function render() {
  error.value = ''
  if (!text.value.trim()) {
    dataUrl.value = ''
    return
  }
  try {
    dataUrl.value = await QRCode.toDataURL(text.value, {
      width: size.value,
      margin: 2,
      errorCorrectionLevel: level.value,
      color: { dark: '#0b0f14', light: '#ffffff' },
    })
  } catch (caught) {
    dataUrl.value = ''
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

watch([text, size, level], render, { immediate: true })

async function download() {
  if (!dataUrl.value) return
  const blob = await (await fetch(dataUrl.value)).blob()
  downloadBlob(blob, 'qrcode.png')
}

const help = {
  usage: {
    zh: '输入文本或网址即可生成二维码。容错等级越高，二维码越密但越耐污损。生成在本地完成，内容不会上传。',
    en: 'Enter text or a URL to generate a QR code. Higher error correction makes the code denser but more damage-resistant. Generation is local; content is never uploaded.',
  },
  faq: [
    {
      question: { zh: '能生成中文二维码吗？', en: 'Does it support Chinese content?' },
      answer: {
        zh: '可以。二维码使用 UTF-8 编码，现代扫描器都能正确识别中文。',
        en: 'Yes. The payload is UTF-8, which modern scanners decode correctly.',
      },
    },
    {
      question: { zh: '容错等级怎么选？', en: 'Which error-correction level should I use?' },
      answer: {
        zh: '屏幕展示用 M 即可；需要印刷或可能磨损时选 Q 或 H。',
        en: 'Use M for screen display; choose Q or H when printing or when wear is likely.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="'QR Code'">
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '内容' : 'Content' }}</span>
        <textarea v-model="text" class="tb-textarea" rows="3" spellcheck="false" />
      </label>

      <div class="row">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '尺寸' : 'Size' }} · {{ size }}px</span>
          <input v-model.number="size" class="range" type="range" min="128" max="640" step="32" />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '容错等级' : 'Error correction' }}</span>
          <select v-model="level" class="tb-select">
            <option value="L">L (7%)</option>
            <option value="M">M (15%)</option>
            <option value="Q">Q (25%)</option>
            <option value="H">H (30%)</option>
          </select>
        </label>
      </div>

      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="dataUrl" :title="locale === 'zh' ? '预览' : 'Preview'" class="panel">
      <template #actions>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="download">{{ t('common.download') }}</button>
      </template>
      <div class="preview">
        <img :src="dataUrl" alt="QR code" />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.field {
  display: block;
}

.row {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.row .field {
  flex: 1 1 160px;
}

.range {
  width: 100%;
  accent-color: var(--tb-accent);
}

.err {
  margin-top: 10px;
}

.panel {
  margin-top: 14px;
}

.preview {
  display: grid;
  place-items: center;
  padding: 14px;
}

.preview img {
  max-width: 100%;
  border-radius: var(--tb-radius);
}
</style>