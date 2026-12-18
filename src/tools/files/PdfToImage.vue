<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { canvasToBlob, downloadBlob, loadImage } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const file = ref<File | null>(null)
const busy = ref(false)
const error = ref('')
const pages = ref<Array<{ index: number; dataUrl: string }>>([])

async function renderPages(picked: File) {
  busy.value = true
  error.value = ''
  pages.value = []
  try {
    const pdfjs = await import('pdfjs-dist')
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

    const doc = await pdfjs.getDocument({ data: new Uint8Array(await picked.arrayBuffer()) }).promise
    const total = Math.min(doc.numPages, 20)

    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const page = await doc.getPage(pageNumber)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      await page.render({ canvas, canvasContext: context, viewport }).promise
      pages.value.push({ index: pageNumber, dataUrl: canvas.toDataURL('image/png') })
    }

    if (doc.numPages > total) {
      error.value =
        props.locale === 'zh'
          ? `仅渲染前 ${total} 页（共 ${doc.numPages} 页）`
          : `Only the first ${total} of ${doc.numPages} pages were rendered`
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  await renderPages(picked)
}

async function downloadPage(index: number) {
  const page = pages.value.find((item) => item.index === index)
  if (!page) return
  const image = await loadImage(page.dataUrl)
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  canvas.getContext('2d')?.drawImage(image, 0, 0)
  const blob = await canvasToBlob(canvas, 'image/png')
  downloadBlob(blob, `page-${index}.png`)
}

async function downloadAll() {
  for (const page of pages.value) await downloadPage(page.index)
}

const help = {
  usage: {
    zh: '选择 PDF 后会在本地渲染为 PNG 图片（最多 20 页，避免占用过多内存）。可单页下载或依次下载全部页面。',
    en: 'A PDF is rendered to PNG images locally, up to 20 pages to bound memory use. Download pages individually or all at once.',
  },
  faq: [
    {
      question: { zh: '为什么渲染很慢？', en: 'Why is rendering slow?' },
      answer: {
        zh: '高分辨率渲染需要逐页解码。2 倍缩放保证清晰度，页数越多耗时越长。',
        en: 'High-resolution rendering decodes each page. The 2× scale keeps text crisp but costs time on long documents.',
      },
    },
    {
      question: { zh: '支持 JPEG 吗？', en: 'Is JPEG supported?' },
      answer: {
        zh: '当前固定导出 PNG 以保证文字锐利；如需 JPEG 可先用图片格式转换工具处理。',
        en: 'PNG is used to keep text sharp. Use the image converter tool afterwards if you need JPEG.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="application/pdf" :hint="locale === 'zh' ? '单个文件最大 50 MB，仅渲染前 20 页' : '50 MB per file, first 20 pages'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>
    <p v-if="busy" class="tb-hint busy">{{ t('common.loading') }}</p>

    <TerminalPanel v-if="pages.length" :title="locale === 'zh' ? '页面' : 'Pages'" class="panel">
      <template #actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="downloadAll">{{ t('common.download') }}</button>
      </template>
      <div class="grid">
        <figure v-for="page in pages" :key="page.index" class="page">
          <img :src="page.dataUrl" :alt="`page ${page.index}`" loading="lazy" />
          <figcaption>
            <span>#{{ page.index }}</span>
            <button type="button" class="tb-btn tb-btn--sm" @click="downloadPage(page.index)">
              {{ t('common.download') }}
            </button>
          </figcaption>
        </figure>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.err,
.busy {
  margin-top: 12px;
}

.panel {
  margin-top: 14px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}

.page {
  margin: 0;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  background: var(--tb-bg-alt);
}

.page img {
  display: block;
  width: 100%;
  height: auto;
}

.page figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}
</style>