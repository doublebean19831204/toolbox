<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PDFDocument } from 'pdf-lib'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob, formatBytes } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const files = ref<File[]>([])
const busy = ref(false)
const error = ref('')
const resultSize = ref(0)

function addFiles(incoming: File[]) {
  error.value = ''
  files.value = [...files.value, ...incoming.filter((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))]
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

async function merge() {
  if (files.value.length < 2) {
    error.value = props.locale === 'zh' ? '请至少选择两个 PDF 文件' : 'Select at least two PDF files'
    return
  }
  busy.value = true
  error.value = ''
  try {
    const merged = await PDFDocument.create()
    for (const file of files.value) {
      const source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false })
      const pages = await merged.copyPages(source, source.getPageIndices())
      pages.forEach((page) => merged.addPage(page))
    }
    const bytes = await merged.save()
    resultSize.value = bytes.byteLength
    downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'merged.pdf')
  } catch (caught) {
    error.value =
      caught instanceof Error
        ? caught.message
        : props.locale === 'zh'
          ? '合并失败，可能是加密或损坏的 PDF'
          : 'Merge failed — the PDF may be encrypted or corrupt'
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '依次选择多个 PDF，用 ↑ ↓ 调整合并顺序，然后点击合并。文件只在本机内存中解析，不会上传。',
    en: 'Pick multiple PDFs, reorder with ↑ ↓, then merge. Files are parsed in local memory only.',
  },
  faq: [
    {
      question: { zh: '加密 PDF 能合并吗？', en: 'Can encrypted PDFs be merged?' },
      answer: {
        zh: '不能。需要先解除密码保护，否则会报错。',
        en: 'No. Remove password protection first, otherwise the merge reports an error.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="application/pdf" multiple :hint="locale === 'zh' ? '支持多选，单个文件最大 50 MB' : 'Multi-select, 50 MB per file'" @files="addFiles" @error="error = $event" />

    <TerminalPanel :title="locale === 'zh' ? '待合并文件' : 'Files to merge'" class="panel">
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
      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || files.length < 2" @click="merge">
        {{ busy ? t('common.loading') : locale === 'zh' ? '合并并下载' : 'Merge & download' }}
      </button>
      <span v-if="resultSize" class="tb-hint">{{ formatBytes(resultSize) }}</span>
    </div>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.panel {
  margin-top: 14px;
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
</style>