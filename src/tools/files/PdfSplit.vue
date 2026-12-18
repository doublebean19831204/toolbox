<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PDFDocument } from 'pdf-lib'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob } from '@/core/file'
import { parseRanges } from '@/core/pdf'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const file = ref<File | null>(null)
const pageCount = ref(0)
const ranges = ref('1-2, 5')
const busy = ref(false)
const error = ref('')

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  error.value = ''
  file.value = picked
  try {
    const doc = await PDFDocument.load(await picked.arrayBuffer())
    pageCount.value = doc.getPageCount()
    ranges.value = `1-${pageCount.value}`
  } catch {
    pageCount.value = 0
    error.value = props.locale === 'zh' ? '无法读取该 PDF（可能已加密）' : 'Could not read this PDF (it may be encrypted)'
  }
}

/** Parses "1-2, 5, 8-" into zero-based page indices with bounds checking. */
async function split() {
  if (!file.value) return
  const selected = parseRanges(ranges.value, pageCount.value)
  if (!selected.length) {
    error.value = props.locale === 'zh' ? '页码范围无效' : 'Page range is invalid'
    return
  }

  busy.value = true
  error.value = ''
  try {
    const source = await PDFDocument.load(await file.value.arrayBuffer())
    const target = await PDFDocument.create()
    const pages = await target.copyPages(source, selected)
    pages.forEach((page) => target.addPage(page))
    const bytes = await target.save()
    downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'split.pdf')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '选择 PDF 后会显示总页数，按 "1-3, 5, 8-" 格式填写页码范围即可导出新文件。页码从 1 开始，越界页码会被忽略。',
    en: 'After choosing a PDF the page count appears. Enter ranges like "1-3, 5, 8-" to export a new file. Pages are 1-based and out-of-range pages are ignored.',
  },
  faq: [
    {
      question: { zh: '能否拆成多个文件？', en: 'Can it produce multiple files?' },
      answer: {
        zh: '当前版本导出单个文件，包含你选择的全部页码。如需多个文件请分批导出。',
        en: 'This version exports one file containing every selected page. Run it again for additional parts.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="application/pdf" :hint="locale === 'zh' ? '单个文件最大 50 MB' : '50 MB per file'" @files="onFiles" @error="error = $event" />

    <TerminalPanel v-if="file" :title="locale === 'zh' ? '页码范围' : 'Page range'" class="panel">
      <p class="meta">{{ file.name }} · {{ pageCount }} {{ locale === 'zh' ? '页' : 'pages' }}</p>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '页码（如 1-3, 5）' : 'Pages (e.g. 1-3, 5)' }}</span>
        <input v-model="ranges" class="tb-input" spellcheck="false" />
      </label>
      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="split">
        {{ busy ? t('common.loading') : locale === 'zh' ? '导出 PDF' : 'Export PDF' }}
      </button>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.panel {
  margin-top: 14px;
}

.meta {
  margin: 0 0 12px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.field {
  display: block;
  margin-bottom: 12px;
}

.err {
  margin-top: 12px;
}
</style>