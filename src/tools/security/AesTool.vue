<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { aesDecrypt, aesEncrypt, generateAesKeyBase64 } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const tab = ref<'encrypt' | 'decrypt'>('encrypt')
const plaintext = ref('')
const key = ref('')
const ciphertext = ref('')
const iv = ref('')
const decryptInput = ref('')
const decryptIv = ref('')
const decryptKey = ref('')
const decrypted = ref('')
const error = ref('')
const busy = ref(false)

function newKey() {
  key.value = generateAesKeyBase64()
}

async function encrypt() {
  busy.value = true
  error.value = ''
  ciphertext.value = ''
  iv.value = ''
  try {
    const payload = await aesEncrypt(plaintext.value, key.value)
    ciphertext.value = payload.ciphertext
    iv.value = payload.iv
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

async function decrypt() {
  busy.value = true
  error.value = ''
  decrypted.value = ''
  try {
    decrypted.value = await aesDecrypt(decryptInput.value, decryptIv.value, decryptKey.value)
  } catch {
    error.value =
      props.locale === 'zh'
        ? '解密失败：密钥、IV 或密文不匹配（AES-GCM 会校验完整性）'
        : 'Decryption failed: key, IV or ciphertext mismatch (AES-GCM verifies integrity)'
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '密钥与 IV 均由 Web Crypto 生成：AES-256-GCM，96 位随机 IV。加密结果与 IV 需一起保存，IV 可以公开但绝不能重复使用。密钥不会上传。',
    en: 'Key and IV come from Web Crypto: AES-256-GCM with a 96-bit random IV. Store the ciphertext together with the IV — the IV can be public but must never repeat. The key is never uploaded.',
  },
  faq: [
    {
      question: { zh: '为什么解密失败？', en: 'Why does decryption fail?' },
      answer: {
        zh: 'AES-GCM 带认证标签，密钥不匹配、IV 不匹配或密文被改动都会解密失败，这正是它安全的原因。',
        en: 'AES-GCM carries an auth tag, so a wrong key, wrong IV or tampered ciphertext all fail. That is exactly why it is safe.',
      },
    },
    {
      question: { zh: '能把密钥存在浏览器里吗？', en: 'Can the key be stored in the browser?' },
      answer: {
        zh: '不建议。localStorage 可被同源脚本读取，密钥应保存在密码管理器中。',
        en: 'Not recommended. Same-origin scripts can read localStorage, so keep keys in a password manager.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <div class="tabs">
      <button type="button" :class="{ 'is-active': tab === 'encrypt' }" @click="tab = 'encrypt'">
        {{ locale === 'zh' ? '加密' : 'Encrypt' }}
      </button>
      <button type="button" :class="{ 'is-active': tab === 'decrypt' }" @click="tab = 'decrypt'">
        {{ locale === 'zh' ? '解密' : 'Decrypt' }}
      </button>
    </div>

    <TerminalPanel v-if="tab === 'encrypt'" :title="'AES-256-GCM'">
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '密钥（Base64，32 字节）' : 'Key (Base64, 32 bytes)' }}</span>
        <div class="key-row">
          <input v-model="key" class="tb-input" spellcheck="false" />
          <button type="button" class="tb-btn tb-btn--sm" @click="newKey">{{ locale === 'zh' ? '生成密钥' : 'New key' }}</button>
        </div>
      </label>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '明文' : 'Plaintext' }}</span>
        <textarea v-model="plaintext" class="tb-textarea" rows="5" spellcheck="false" />
      </label>
      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !plaintext || !key" @click="encrypt">
        {{ busy ? t('common.loading') : (locale === 'zh' ? '加密' : 'Encrypt') }}
      </button>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="tab === 'encrypt' && ciphertext" :title="locale === 'zh' ? '密文' : 'Ciphertext'" class="panel">
      <div class="out">
        <span class="out__label">IV</span>
        <code class="out__value">{{ iv }}</code>
        <CopyButton :text="iv" small />
      </div>
      <div class="out">
        <span class="out__label">DATA</span>
        <code class="out__value">{{ ciphertext }}</code>
        <CopyButton :text="ciphertext" small />
      </div>
    </TerminalPanel>

    <TerminalPanel v-if="tab === 'decrypt'" :title="'AES-256-GCM'">
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '密钥' : 'Key' }}</span>
        <input v-model="decryptKey" class="tb-input" spellcheck="false" />
      </label>
      <label class="field">
        <span class="tb-label">IV</span>
        <input v-model="decryptIv" class="tb-input" spellcheck="false" />
      </label>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '密文（Base64）' : 'Ciphertext (Base64)' }}</span>
        <textarea v-model="decryptInput" class="tb-textarea" rows="4" spellcheck="false" />
      </label>
      <button type="button" class="tb-btn tb-btn--primary" :disabled="busy || !decryptInput" @click="decrypt">
        {{ busy ? t('common.loading') : (locale === 'zh' ? '解密' : 'Decrypt') }}
      </button>
      <p v-if="error" class="tb-error err">{{ error }}</p>
      <div v-if="decrypted" class="out plain">
        <span class="out__label">OUT</span>
        <code class="out__value">{{ decrypted }}</code>
        <CopyButton :text="decrypted" small />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.tabs {
  display: inline-flex;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  overflow: hidden;
  margin-bottom: 14px;
}

.tabs button {
  padding: 7px 15px;
  border: 0;
  background: transparent;
  color: var(--tb-text-dim);
  font-family: var(--tb-font-mono);
  font-size: 12px;
  cursor: pointer;
}

.tabs button.is-active {
  background: rgba(57, 255, 136, 0.12);
  color: var(--tb-accent);
}

.field {
  display: block;
  margin-bottom: 11px;
}

.key-row {
  display: flex;
  gap: 8px;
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

.out.plain {
  margin-top: 12px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  padding: 9px 11px;
  background: var(--tb-bg-alt);
}

.out:last-child {
  border-bottom: 0;
}

.out__label {
  flex: 0 0 48px;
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