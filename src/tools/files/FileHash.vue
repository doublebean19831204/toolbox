<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { formatBytes } from '@/core/file'
import { hashBytes, toBase64, toHex, type HashAlgorithm } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const file = ref<File | null>(null)
const busy = ref(false)
const error = ref('')
const results = ref<Array<{ algorithm: HashAlgorithm; hex: string; base64: string }>>([])

const ALGORITHMS: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  busy.value = true
  error.value = ''
  results.value = []

  try {
    // Read once, then hash the same buffer per algorithm to avoid re-reading a
    // potentially large file four times.
    const bytes = new Uint8Array(await picked.arrayBuffer())
    for (const algorithm of ALGORITHMS) {
      const digest = await hashBytes(algorithm, bytes)
      results.value.push({ algorithm, hex: toHex(digest), base64: toBase64(digest) })
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '选择文件后会一次性计算 SHA-1、SHA-256、SHA-384 与 SHA-512。文件在浏览器内存中读取，不会上传。大文件受内存限制，建议小于 200 MB。',
    en: 'Selecting a file computes SHA-1, SHA-256, SHA-384 and SHA-512 at once. The file is read into local memory and never uploaded. Very large files are limited by memory — under 200 MB is recommended.',
  },
  faq: [
    {
      question: { zh: '为什么没有 MD5？', en: 'Why is MD5 missing?' },
      answer: {
        zh: 'MD5 已被证明可构造碰撞，不应再用于完整性校验。Web Crypto 也不提供 MD5。',
        en: 'MD5 collisions are practical, so it should not be used for integrity checks, and Web Crypto does not expose it.',
      },
    },
    {
      question: { zh: 'SHA-1 还能用吗？', en: 'Is SHA-1 still usable?' },
      answer: {
        zh: '只用于Legacy 系统的兼容校验。安全场景请使用 SHA-256 及以上。',
        en: 'Only for legacy compatibility checks. Use SHA-256 or stronger for anything security-relevant.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone :hint="locale === 'zh' ? '任意文件，建议小于 200 MB' : 'Any file, under 200 MB recommended'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>
    <p v-if="busy" class="tb-hint busy">{{ t('common.loading') }}</p>

    <TerminalPanel v-if="file" :title="file.name" class="panel">
      <p class="meta">{{ formatBytes(file.size) }} · {{ file.type || 'unknown' }}</p>

      <div v-for="row in results" :key="row.algorithm" class="hash">
        <div class="hash__head">
          <span class="hash__algo">{{ row.algorithm }}</span>
          <span v-if="row.algorithm === 'SHA-1'" class="tb-tag tb-tag--warn">{{ locale === 'zh' ? '不安全' : 'Legacy' }}</span>
          <CopyButton :text="row.hex" small />
        </div>
        <code class="hash__value">{{ row.hex }}</code>
        <code class="hash__value hash__value--dim">base64: {{ row.base64 }}</code>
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

.meta {
  margin: 0 0 14px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.hash {
  padding: 10px 0;
  border-top: 1px solid var(--tb-border);
}

.hash:first-of-type {
  border-top: 0;
}

.hash__head {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 5px;
}

.hash__algo {
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-accent);
}

.hash__head :deep(button) {
  margin-left: auto;
}

.hash__value {
  display: block;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text);
  word-break: break-all;
  line-height: 1.6;
}

.hash__value--dim {
  color: var(--tb-text-dim);
  opacity: 0.8;
}
</style>