<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const value = ref('255')
const base = ref<2 | 8 | 10 | 16>(10)
const error = ref('')

const decimal = computed(() => {
  error.value = ''
  const clean = value.value.trim().replace(/^0[xbo]/i, '').replace(/[_\s]/g, '')
  if (!clean) return null

  const patterns: Record<number, RegExp> = {
    2: /^-?[01]+$/,
    8: /^-?[0-7]+$/,
    10: /^-?\d+$/,
    16: /^-?[0-9a-fA-F]+$/,
  }
  if (!patterns[base.value].test(clean)) {
    error.value = props.locale === 'zh' ? `不是合法的 ${base.value} 进制数字` : `Not a valid base-${base.value} number`
    return null
  }

  const negative = clean.startsWith('-')
  const parsed = Number.parseInt(negative ? clean.slice(1) : clean, base.value)
  if (!Number.isSafeInteger(parsed)) {
    error.value = props.locale === 'zh' ? '超出安全整数范围（2^53-1）' : 'Exceeds the safe integer range (2^53-1)'
    return null
  }
  return negative ? -parsed : parsed
})

const rows = computed(() => {
  const parsed = decimal.value
  if (parsed === null) return []
  const negative = parsed < 0
  const magnitude = Math.abs(parsed)
  const sign = negative ? '-' : ''
  return [
    { label: 'BIN', value: `${sign}${magnitude.toString(2)}`, prefix: '0b' },
    { label: 'OCT', value: `${sign}${magnitude.toString(8)}`, prefix: '0o' },
    { label: 'DEC', value: String(parsed), prefix: '' },
    { label: 'HEX', value: `${sign}${magnitude.toString(16).toUpperCase()}`, prefix: '0x' },
  ]
})

const help = {
  usage: {
    zh: '选择输入进制后输入数值，下方会同时显示四种进制。负数使用符号位表示（-FF），不使用补码。',
    en: 'Choose the input base and type a number; all four bases update. Negatives use a sign prefix (-FF) rather than two\'s complement.',
  },
  faq: [
    {
      question: { zh: '可以作为位运算查看器吗？', en: 'Can I use it for bit inspection?' },
      answer: {
        zh: '可以查看二进制表示。需要按位运算（AND/OR/XOR/移位）时请使用开发者工具或脚本。',
        en: 'You can inspect the binary form. For AND/OR/XOR or shifts use a developer console or script.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '输入' : 'Input'">
      <div class="row">
        <select v-model.number="base" class="tb-select base">
          <option :value="2">Binary (2)</option>
          <option :value="8">Octal (8)</option>
          <option :value="10">Decimal (10)</option>
          <option :value="16">Hex (16)</option>
        </select>
        <input v-model="value" class="tb-input" spellcheck="false" />
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel :title="locale === 'zh' ? '结果' : 'Result'" class="panel">
      <div v-for="row in rows" :key="row.label" class="out">
        <span class="out__label">{{ row.label }}</span>
        <code class="out__value">{{ row.prefix }}{{ row.value }}</code>
        <CopyButton :text="`${row.prefix}${row.value}`" small />
      </div>
      <p v-if="!rows.length && !error" class="tb-hint">{{ t('common.empty') }}</p>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 10px;
}

.base {
  width: 160px;
  flex: 0 0 auto;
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

.out:last-of-type {
  border-bottom: 0;
}

.out__label {
  flex: 0 0 46px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

.out__value {
  flex: 1;
  font-family: var(--tb-font-mono);
  font-size: 13px;
  color: var(--tb-accent);
  word-break: break-all;
}
</style>