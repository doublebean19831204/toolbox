<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { HASH_ALGORITHMS, WEAK_ALGORITHMS, hashText, toBase64, toHex, type HashAlgorithm } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const algorithm = ref<HashAlgorithm>('SHA-256')
const hex = ref('')
const base64 = ref('')
const error = ref('')
const busy = ref(false)

async function run() {
  busy.value = true
  error.value = ''
  hex.value = ''
  base64.value = ''
  try {
    const digest = await hashText(algorithm.value, input.value)
    hex.value = toHex(digest)
    base64.value = toBase64(digest)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '输入文本后点击计算，会同时给出十六进制与 Base64 两种摘要表示。计算在浏览器内完成，文本不会上传。',
    en: 'Enter text to compute a digest in both hex and Base64. Hashing happens locally; the text is never uploaded.',
  },
  faq: [
    {
      question: { zh: '哈希可逆吗？', en: 'Are hashes reversible?' },
      answer: {
        zh: '不可逆。哈希是单向摘要，只能比对不能还原原文。',
        en: 'No. A hash is a one-way digest — you can compare but never recover the input.',
      },
    },
    {
      question: { zh: '为什么提示 SHA-1 不安全？', en: 'Why is SHA-1 flagged as unsafe?' },
      answer: {
        zh: 'SHA-1 已被证明可构造碰撞，不能用于数字签名等安全场景，仅保留用于兼容旧系统。',
        en: 'SHA-1 collisions are practical, so it must not be used for signatures. It remains only for legacy compatibility.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '输入' : 'Input'">
      <textarea v-model="input" class="tb-textarea" rows="6" spellcheck="false" :placeholder="t('common.input')" />
      <div class="row">
        <select v-model="algorithm" class="tb-select algo">
          <option v-for="item in HASH_ALGORITHMS" :key="item" :value="item">{{ item }}</option>
        </select>
        <span v-if="WEAK_ALGORITHMS.has(algorithm)" class="tb-tag tb-tag--warn">{{ locale === 'zh' ? '不安全' : 'Unsafe' }}</span>
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="hex" :title="algorithm" class="panel">
      <div class="out">
        <span class="out__label">HEX</span>
        <code class="out__value">{{ hex }}</code>
        <CopyButton :text="hex" small />
      </div>
      <div class="out">
        <span class="out__label">Base64</span>
        <code class="out__value">{{ base64 }}</code>
        <CopyButton :text="base64" small />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 11px;
  flex-wrap: wrap;
}

.algo {
  width: 140px;
}

.row :deep(button) {
  margin-left: auto;
}

.err {
  margin-top: 10px;
}

.panel {
  margin-top: 14px;
}

.out {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--tb-border);
}

.out:last-child {
  border-bottom: 0;
}

.out__label {
  flex: 0 0 60px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

.out__value {
  flex: 1;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-accent);
  word-break: break-all;
}
</style>