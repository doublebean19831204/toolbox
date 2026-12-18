<script setup lang="ts">
import { ref } from 'vue'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { extensionOf, formatBytes, readFileAsText } from '@/core/file'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

interface FileFacts {
  name: string
  size: number
  type: string
  extension: string
  modified: string
  encoding: string
  magic: string
  lines: number | null
}

const facts = ref<FileFacts | null>(null)
const error = ref('')

const MAGIC: Array<{ signature: number[]; label: string }> = [
  { signature: [0x89, 0x50, 0x4e, 0x47], label: 'PNG' },
  { signature: [0xff, 0xd8, 0xff], label: 'JPEG' },
  { signature: [0x47, 0x49, 0x46, 0x38], label: 'GIF' },
  { signature: [0x25, 0x50, 0x44, 0x46], label: 'PDF' },
  { signature: [0x50, 0x4b, 0x03, 0x04], label: 'ZIP / Office' },
  { signature: [0x52, 0x49, 0x46, 0x46], label: 'RIFF / WebP / WAV' },
  { signature: [0x1f, 0x8b], label: 'GZIP' },
]

async function onFiles(incoming: File[]) {
  const file = incoming[0]
  if (!file) return
  error.value = ''
  facts.value = null

  try {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer())
    const magic = MAGIC.find((entry) => entry.signature.every((byte, index) => head[index] === byte))?.label ?? 'unknown'

    let encoding = 'binary'
    let lines: number | null = null
    const isTextish = file.type.startsWith('text/') || /\.(txt|md|json|csv|log|xml|yml|yaml|html|css|js|ts)$/i.test(file.name)

    if (isTextish && file.size <= 5 * 1024 * 1024) {
      const text = await readFileAsText(file)
      encoding = text.includes('\ufffd') ? 'utf-8 (lossy)' : text.startsWith('\ufeff') ? 'utf-8 with BOM' : 'utf-8'
      lines = text ? text.split(/\r?\n/).length : 0
    }

    facts.value = {
      name: file.name,
      size: file.size,
      type: file.type || 'unknown',
      extension: extensionOf(file.name) || '—',
      modified: new Date(file.lastModified).toLocaleString(),
      encoding,
      magic,
      lines,
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const rows = () => {
  const current = facts.value
  if (!current) return []
  return [
    { label: props.locale === 'zh' ? '文件名称' : 'File name', value: current.name },
    { label: props.locale === 'zh' ? '大小' : 'Size', value: `${formatBytes(current.size)} (${current.size.toLocaleString()} B)` },
    { label: 'MIME', value: current.type },
    { label: props.locale === 'zh' ? '扩展名' : 'Extension', value: current.extension },
    { label: props.locale === 'zh' ? '修改时间' : 'Modified', value: current.modified },
    { label: props.locale === 'zh' ? '内容签名' : 'Magic bytes', value: current.magic },
    { label: props.locale === 'zh' ? '编码' : 'Encoding', value: current.encoding },
    ...(current.lines === null ? [] : [{ label: props.locale === 'zh' ? '行数' : 'Lines', value: String(current.lines) }]),
  ]
}

const help = {
  usage: {
    zh: '选择文件后显示名称、大小、MIME、扩展名、修改时间与文件头签名。文本类文件还会额外显示编码和行数。MIME 由浏览器根据扩展名推断，不一定等于真实内容。',
    en: 'Shows name, size, MIME, extension, modified time and magic-byte signature. Text files also report encoding and line count. MIME is inferred by the browser from the extension and may not match the real content.',
  },
  faq: [
    {
      question: { zh: '为什么 MIME 与实际不符？', en: 'Why does MIME disagree with reality?' },
      answer: {
        zh: '浏览器对未知扩展名会回退为 application/octet-stream。可对照「内容签名」判断真实类型。',
        en: 'Browsers fall back to application/octet-stream for unknown extensions. Compare with the magic-byte row to judge the real type.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone :hint="locale === 'zh' ? '任意文件，读取本地元数据' : 'Any file; metadata is read locally'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="facts" :title="locale === 'zh' ? '文件信息' : 'File information'" class="panel">
      <template #actions>
        <CopyButton :text="rows().map((row) => `${row.label}: ${row.value}`).join('\n')" small />
      </template>
      <dl class="facts">
        <div v-for="row in rows()" :key="row.label" class="facts__row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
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

.facts {
  margin: 0;
}

.facts__row {
  display: flex;
  gap: 14px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.facts__row:last-child {
  border-bottom: 0;
}

.facts dt {
  flex: 0 0 130px;
  color: var(--tb-text-dim);
}

.facts dd {
  margin: 0;
  color: var(--tb-text);
  word-break: break-all;
}
</style>