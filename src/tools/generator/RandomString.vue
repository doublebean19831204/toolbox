<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { generateRandomString } from '@/core/random'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const PRESETS = {
  alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  hex: '0123456789abcdef',
  base32: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
}

const preset = ref<'alnum' | 'lower' | 'upper' | 'hex' | 'base32' | 'custom'>('alnum')
const custom = ref('abcdef123456')
const length = ref(24)
const count = ref(3)
const strings = ref<string[]>([])
const error = ref('')

function charset(): string {
  return preset.value === 'custom' ? custom.value : PRESETS[preset.value]
}

function generate() {
  error.value = ''
  try {
    strings.value = generateRandomString(charset(), length.value, count.value)
  } catch (caught) {
    strings.value = []
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

generate()

const help = {
  usage: {
    zh: '从预设字符集中生成随机字符串，使用加密安全随机源。适合生成 API Key、盐值与测试数据。',
    en: 'Generates random strings from a preset charset using a CSPRNG — handy for API keys, salts and test data.',
  },
  faq: [
    {
      question: { zh: '生成的字符串能当密码吗？', en: 'Can these strings be passwords?' },
      answer: {
        zh: '可以，但密码生成器会额外保证字符类别覆盖并显示熵值，更适合该用途。',
        en: 'They can be, but the Password Generator additionally guarantees character-class coverage and reports entropy.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '参数' : 'Parameters'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '字符集' : 'Charset' }}</span>
          <select v-model="preset" class="tb-select">
            <option value="alnum">A-Z a-z 0-9</option>
            <option value="lower">a-z</option>
            <option value="upper">A-Z</option>
            <option value="hex">HEX (0-9 a-f)</option>
            <option value="base32">Base32</option>
                      <option value="custom">{{ locale === 'zh' ? '自定义' : 'Custom' }}</option>
          </select>
        </label>
                  <label v-if="preset === 'custom'" class="field">
                    <span class="tb-label">{{ locale === 'zh' ? '自定义字符' : 'Custom characters' }}</span>
                    <input v-model="custom" class="tb-input" spellcheck="false" />
                  </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '长度' : 'Length' }}</span>
          <input v-model.number="length" class="tb-input" type="number" min="1" max="4096" />
        </label>
        <label class="field">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="count" class="tb-input" type="number" min="1" max="500" />
        </label>
        <button type="button" class="tb-btn tb-btn--primary" @click="generate">{{ locale === 'zh' ? '生成' : 'Generate' }}</button>
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="strings.length" :title="locale === 'zh' ? '结果' : 'Result'" class="panel">
      <div v-for="(value, index) in strings" :key="index" class="row-out">
        <code>{{ value }}</code>
        <CopyButton :text="value" small />
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: end;
  gap: 11px;
  flex-wrap: wrap;
}

.field {
  flex: 0 1 150px;
}

.err {
  margin-top: 10px;
}

.panel {
  margin-top: 14px;
}

.row-out {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid var(--tb-border);
}

.row-out:last-child {
  border-bottom: 0;
}

.row-out code {
  flex: 1;
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
  color: var(--tb-text);
  word-break: break-all;
}
</style>