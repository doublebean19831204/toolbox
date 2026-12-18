<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { generatePassword } from '@/core/random'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const length = ref(20)
const lower = ref(true)
const upper = ref(true)
const digits = ref(true)
const symbols = ref(true)
const excludeAmbiguous = ref(true)
const count = ref(1)
const passwords = ref<string[]>([])
const error = ref('')

function generate() {
  error.value = ''
  try {
    passwords.value = Array.from({ length: Math.max(1, Math.min(50, count.value)) }, () =>
      generatePassword({
        length: length.value,
        lower: lower.value,
        upper: upper.value,
        digits: digits.value,
        symbols: symbols.value,
        excludeAmbiguous: excludeAmbiguous.value,
      }),
    )
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

generate()

const poolSize = computed(() => {
  let size = 0
  if (lower.value) size += 26
  if (upper.value) size += 26
  if (digits.value) size += 10
  if (symbols.value) size += 24
  return excludeAmbiguous.value ? Math.max(0, size - 10) : size
})

const entropy = computed(() => (poolSize.value > 0 ? Math.round(Math.log2(poolSize.value) * length.value) : 0))

const strength = computed(() => {
  if (entropy.value >= 100) return { label: props.locale === 'zh' ? '极强' : 'Excellent', cls: 'tb-tag--accent' }
  if (entropy.value >= 70) return { label: props.locale === 'zh' ? '强' : 'Strong', cls: 'tb-tag--accent' }
  if (entropy.value >= 45) return { label: props.locale === 'zh' ? '一般' : 'Fair', cls: 'tb-tag--warn' }
  return { label: props.locale === 'zh' ? '偏弱' : 'Weak', cls: 'tb-tag--warn' }
})

const help = {
  usage: {
    zh: '使用 Web Crypto 的密码学安全随机数生成密码，并通过拒绝采样与洗牌保证每种字符都至少出现一次。熵值按字符集大小与长度估算。',
    en: 'Passwords come from the Web Crypto CSPRNG, with rejection sampling and a shuffle so each selected class appears at least once. Entropy is estimated from pool size and length.',
  },
  faq: [
    {
      question: { zh: '生成的密码会被记录吗？', en: 'Are generated passwords stored?' },
      answer: {
        zh: '不会。密码只存在于当前页面内存中，刷新即消失，也不会写入 localStorage。',
        en: 'No. They live only in page memory and disappear on refresh — nothing is written to localStorage.',
      },
    },
    {
      question: { zh: '多少位算安全？', en: 'How long is safe?' },
      answer: {
        zh: '一般建议至少 16 位、熵值 80 bit 以上。重要账户建议 20 位以上并配合双因素认证。',
        en: 'Aim for at least 16 characters and 80 bits of entropy; use 20+ with 2FA for critical accounts.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '生成选项' : 'Options'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '长度' : 'Length' }} · {{ length }}</span>
          <input v-model.number="length" class="range" type="range" min="4" max="64" />
        </label>
        <label class="field small">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="count" class="tb-input" type="number" min="1" max="50" />
        </label>
      </div>

      <div class="checks">
        <label class="tb-checkbox"><input v-model="lower" type="checkbox" />a-z</label>
        <label class="tb-checkbox"><input v-model="upper" type="checkbox" />A-Z</label>
        <label class="tb-checkbox"><input v-model="digits" type="checkbox" />0-9</label>
        <label class="tb-checkbox"><input v-model="symbols" type="checkbox" />!@#$</label>
        <label class="tb-checkbox"><input v-model="excludeAmbiguous" type="checkbox" />{{ locale === 'zh' ? '排除易混淆字符' : 'Exclude ambiguous' }}</label>
      </div>

      <p v-if="error" class="tb-error">{{ error }}</p>

      <div class="actions">
        <button type="button" class="tb-btn tb-btn--primary" @click="generate">{{ locale === 'zh' ? '重新生成' : 'Regenerate' }}</button>
        <span class="tb-tag" :class="strength.cls">{{ strength.label }} · {{ entropy }} bit</span>
      </div>
    </TerminalPanel>

    <TerminalPanel v-if="passwords.length" :title="locale === 'zh' ? '结果' : 'Result'" class="panel">
      <div v-for="(password, index) in passwords" :key="index" class="pw">
        <code class="pw__value">{{ password }}</code>
        <CopyButton :text="password" small />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 14px;
  align-items: end;
  flex-wrap: wrap;
}

.field {
  flex: 1 1 200px;
}

.field.small {
  flex: 0 0 90px;
}

.range {
  width: 100%;
  accent-color: var(--tb-accent);
}

.checks {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 14px;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

.panel {
  margin-top: 14px;
}

.pw {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tb-border);
}

.pw:last-child {
  border-bottom: 0;
}

.pw__value {
  flex: 1;
  font-family: var(--tb-font-mono);
  font-size: 13px;
  color: var(--tb-accent);
  word-break: break-all;
}
</style>