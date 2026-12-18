<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PDFDocument } from 'pdf-lib'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob, formatBytes, loadImage, readFileAsDataUrl } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

type PageSize = 'fit' | 'a4' | 'letter'

const files = ref<File[]>([])
const pageSize = ref<PageSize>('fit')
const margin = ref(0)
const busy = ref(false)
const error = ref('')
const outputSize = ref(0)

function addFiles(incoming: File[]) {
  error.value = ''
  files.value = [...files.value, ...incoming.filter((file) => file.type.startsWith('image/'))]
}

function remove(index: number) {
  files.value = files.value.filter((_, position) => position !== index)
}

function move(index: number, direction: -1 | 1) {
  const next = [...files.value]
  const target = index + direction
  if (target < 0 || target >= next.length) return
  ;[next[index], next[target]] = [next[target], next[index]]
  files.value = next
}

const A4: [number, number] = [595.28, 841.89]
const LETTER: [number, number] = [612, 792]

async function build() {
  if (!files.value.length) return
  busy.value = true
  error.value = ''
  outputSize.value = 0

  try {
    const pdf = await PDFDocument.create()

    for (const file of files.value) {
      const dataUrl = await readFileAsDataUrl(file)
      const bytes = await file.arrayBuffer()
      const image = file.type === 'image/png'
        ? await pdf.embedPng(bytes)
        : file.type === 'image/jpeg'
          ? await pdf.embedJpg(bytes)
          : await (async () => {
              // WebP/AVIF/GIF have no pdf-lib decoder, so re-encode via canvas.
              const element = await loadImage(dataUrl)
              const canvas = document.createElement('canvas')
              canvas.width = element.naturalWidth
              canvas.height = element.naturalHeight
              canvas.getContext('2d')?.drawImage(element, 0, 0)
              const pngUrl = canvas.toDataURL('image/png')
              const pngBytes = await (await fetch(pngUrl)).arrayBuffer()
              return pdf.embedPng(pngBytes)
            })()

      const size = pageSize.value === 'fit' ? null : pageSize.value === 'a4' ? A4 : LETTER
      const pad = margin.value

      if (!size) {
        const page = pdf.addPage([image.width + pad * 2, image.height + pad * 2])
        page.drawImage(image, { x: pad, y: pad, width: image.width, height: image.height })
        continue
      }

      const [pageWidth, pageHeight] = size
      const page = pdf.addPage([pageWidth, pageHeight])
      const available = { width: pageWidth - pad * 2, height: pageHeight - pad * 2 }
      const scale = Math.min(available.width / image.width, available.height / image.height)
      const width = image.width * scale
      const height = image.height * scale
      page.drawImage(image, {
        x: (pageWidth - width) / 2,
        y: (pageHeight - height) / 2,
        width,
        height,
      })
    }

    const bytes = await pdf.save()
    outputSize.value = bytes.byteLength
    downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'images.pdf')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '依次添加图片，可调整顺序。选择「适应图片」时页面尺寸等于图片尺寸；A4 / Letter 会自动等比缩放并居中。WebP 等格式会先转成 PNG 再嵌入。',
    en: 'Add images and reorder them. Fit page size matches the image exactly; A4/Letter scale proportionally and center it. WebP and similar formats are re-encoded to PNG first.',
  },
  faq: [
    {
      question: { zh: '图片会被压缩吗？', en: 'Are images recompressed?' },
      answer: {
        zh: 'PNG 与 JPEG 原样嵌入，不重新压缩；其它格式会转成 PNG，体积可能变大。',
        en: 'PNG and JPEG are embedded untouched. Other formats are converted to PNG, which may increase file size.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/*" multiple :hint="locale === 'zh' ? '支持 JPG / PNG / WebP，单个最大 50 MB' : 'JPG / PNG / WebP, 50 MB each'" @files="addFiles" @error="error = $event" />

    <TerminalPanel :title="locale === 'zh' ? '页面设置' : 'Page setup'" class="panel">
      <div class="options">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '页面尺寸' : 'Page size' }}</span>
          <select v-model="pageSize" class="tb-select">
            <option value="fit">{{ locale === 'zh' ? '适应图片' : 'Fit image' }}</option>
            <option value="a4">A4</option>
            <option value="letter">Letter</option>
          </select>
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '页边距（pt）' : 'Margin (pt)' }}</span>
          <input v-model.number="margin" class="tb-input" type="number" min="0" max="120" />
        </label>
      </div>

      <p v-if="!files.length" class="tb-hint">{{ t('common.empty') }}</p>
      <ol v-else class="list">
        <li v-for="(file, index) in files" :key="file.name + index" class="list__row">
          <span class="list__name">{{ file.name }}</span>
          <span class="list__size">{{ formatBytes(file.size) }}</span>
          <button type="button" class="tb-btn tb-btn--sm" :disabled="index === 0" @click="move(index, -1)">↑</button>
          <button type="button" class="tb-btn tb-btn--sm" :disabled="index === files.length - 1" @click="move(index, 1)">↓</button>
          <button type="button" class="tb-btn tb-btn--sm tb-btn--danger" @click="remove(index)">✕</button>
        </li>
      </ol>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <div class="actions">
      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !files.length" @click="build">
        {{ busy ? t('common.loading') : locale === 'zh' ? '生成 PDF' : 'Create PDF' }}
      </button>
      <span v-if="outputSize" class="tb-hint">{{ formatBytes(outputSize) }}</span>
    </div>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.panel {
  margin-top: 14px;
}

.options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 14px;
}

.field {
  display: block;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.list__row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.list__row:last-child {
  border-bottom: 0;
}

.list__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list__size {
  color: var(--tb-text-dim);
}

.err {
  margin-top: 12px;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

@media (max-width: 620px) {
  .options {
    grid-template-columns: 1fr;
  }
}
</style>