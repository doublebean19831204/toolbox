<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { decodeJwt, describeJwtClaims } from '@/core/encoding'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)
const header = ref('')
const payload = ref('')
const claims = ref<Array<{ key: string; label: string; value: string; expired?: boolean }>>([])

function parse() {
  error.value = ''
  header.value = ''
  payload.value = ''
  claims.value = []
  if (!input.value.trim()) return tool.value?.setOutput('')

  try {
    const parts = decodeJwt(input.value)
    header.value = JSON.stringify(parts.header, null, 2)
    payload.value = JSON.stringify(parts.payload, null, 2)
    claims.value = describeJwtClaims(parts.payload)
    tool.value?.setOutput(`${header.value}\n\n${payload.value}`)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const expired = computed(() => claims.value.find((claim) => claim.key === 'exp')?.expired)

const sample =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlRvb2xCb3giLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMzYwMH0.signature'

function loadSample() {
  input.value = sample
  parse()
}

const help = {
  usage: {
    zh: '粘贴 JWT 后会自动拆分 Header 与 Payload 并格式化。时间类字段（exp / iat / nbf）会转成可读时间，exp 已过期时会有提示。',
    en: 'Paste a JWT to split and format the header and payload. Time claims (exp / iat / nbf) are rendered as readable dates, and an expired exp is flagged.',
  },
  faq: [
    {
      question: { zh: '会验证签名吗？', en: 'Is the signature verified?' },
      answer: {
        zh: '不会。验证需要密钥或公钥，本工具只做解码。任何来源不明的 Token 都不应因为「能解析」就被信任。',
        en: 'No. Verification requires a key or public key, so this tool only decodes. A token that parses is not automatically trustworthy.',
      },
    },
    {
      question: { zh: 'Base64URL 与 Base64 有区别吗？', en: 'How does Base64URL differ from Base64?' },
      answer: {
        zh: 'JWT 使用 - 和 _ 代替 + /，并省略 = 填充。工具会自动归一化后再解码。',
        en: 'JWT uses - and _ instead of + and /, and drops = padding. The tool normalizes both before decoding.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool
      ref="tool"
      v-model="input"
      input-label="JWT"
      output-label="Header + Payload"
      placeholder="eyJhbGciOi..."
      filename="jwt.json"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="loadSample">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="parse">{{ locale === 'zh' ? '解析' : 'Decode' }}</button>
      </template>
      <template #below>
        <div v-if="claims.length" class="claims">
          <span class="tb-tag" :class="expired ? 'tb-tag--warn' : 'tb-tag--accent'">
            {{ expired ? (locale === 'zh' ? '已过期' : 'Expired') : (locale === 'zh' ? '未过期' : 'Not expired') }}
          </span>
          <div v-for="claim in claims" :key="claim.key" class="claims__row">
            <code>{{ claim.key }}</code>
            <span>{{ claim.value }}</span>
          </div>
        </div>
        <p class="warn">
          {{ locale === 'zh' ? '本工具不验证签名，请勿据此判断 Token 是否可信。' : 'Signature is not verified — never treat a decoded token as trusted.' }}
        </p>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.claims {
  margin-top: 12px;
  padding: 11px 13px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.claims__row {
  display: flex;
  gap: 10px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.claims__row code {
  color: var(--tb-cyan);
  min-width: 60px;
}

.warn {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--tb-warn);
}
</style>