<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { HASH_ALGORITHMS, hmac, type HashAlgorithm } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const message = ref('')
const key = ref('')
const algorithm = ref<HashAlgorithm>('SHA-256')
const result = ref<{ hex: string; base64: string } | null>(null)
const error = ref('')
const busy = ref(false)

async function run() {
  busy.value = true
  error.value = ''
  result.value = null
  try {
    result.value = await hmac(algorithm.value, key.value, message.value)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '输入消息与密钥后计算 HMAC。密钥只存在于页面内存，不会被记录或上传。HMAC 常用于校验请求来源，密钥强度直接决定安全性。',
    en: 'Compute an HMAC from a message and key. The key stays in page memory and is never stored or uploaded. HMACs verify request origin, so key strength drives security.',
  },
  faq: [
    {
      question: { zh: 'HMAC 与普通哈希的区别？', en: 'How does HMAC differ from a plain hash?' },
      answer: {
        zh: 'HMAC 混入密钥，因此只有持有密钥的一方能生成相同签名，可防止伪造。',
        en: 'HMAC mixes in a secret key, so only someone holding that key can reproduce the signature — preventing forgery.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="'HMAC'">
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '密钥' : 'Key' }}</span>
        <input v-model="key" class="tb-input" type="password" autocomplete="off" spellcheck="false" />
      </label>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '消息' : 'Message' }}</span>
        <textarea v-model="message" class="tb-textarea" rows="5" spellcheck="false" />
      </label>
      <div class="row">
        <select v-model="algorithm" class="tb-select algo">
          <option v-for="item in HASH_ALGORITHMS" :key="item" :value="item">{{ item }}</option>
        </select>
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !key" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="result" :title="`HMAC-${algorithm}`" class="panel">
      <div class="out">
        <span class="out__label">HEX</span>
        <code class="out__value">{{ result.hex }}</code>
        <CopyButton :text="result.hex" small />
      </div>
      <div class="out">
        <span class="out__label">Base64</span>
        <code class="out__value">{{ result.base64 }}</code>
        <CopyButton :text="result.base64" small />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.field {
  display: block;
  margin-bottom: 11px;
}

.row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 11px;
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