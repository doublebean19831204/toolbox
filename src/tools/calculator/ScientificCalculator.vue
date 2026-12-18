<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { evaluateExpression } from '@/core/calc'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const expression = ref('')
const result = ref('')
const error = ref('')
const history = ref<Array<{ expression: string; value: string }>>([])

const KEYS = [
  ['sin', 'cos', 'tan', 'sqrt'],
  ['log', 'ln', 'exp', 'abs'],
  ['(', ')', '^', '!'],
  ['7', '8', '9', '/'],
  ['4', '5', '6', '*'],
  ['1', '2', '3', '-'],
  ['0', '.', 'pi', '+'],
]

function append(token: string) {
  const needsParen = ['sin', 'cos', 'tan', 'sqrt', 'log', 'ln', 'exp', 'abs'].includes(token)
  expression.value += needsParen ? `${token}(` : token
}

function backspace() {
  expression.value = expression.value.slice(0, -1)
}

function clear() {
  expression.value = ''
  result.value = ''
  error.value = ''
}

function run() {
  error.value = ''
  if (!expression.value.trim()) {
    result.value = ''
    return
  }

  try {
    const value = evaluateExpression(expression.value)
    const formatted = Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(12)))
    result.value = formatted
    history.value = [{ expression: expression.value, value: formatted }, ...history.value].slice(0, 8)
  } catch (caught) {
    result.value = ''
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const help = {
  usage: {
    zh: '表达式由自研解析器求值，不使用 eval，因此无法执行任意代码。支持 + - * / % ^、括号、阶乘、三角函数、对数与 pi / e 常量。',
    en: 'Expressions are evaluated by a purpose-built parser rather than eval, so arbitrary code cannot run. It supports + - * / % ^, parentheses, factorial, trigonometry, logarithms and the pi/e constants.',
  },
  faq: [
    {
      question: { zh: '三角函数用的是角度还是弧度？', en: 'Do trig functions take degrees or radians?' },
      answer: { zh: '全部使用弧度，与 JavaScript 保持一致。', en: 'All of them use radians, matching JavaScript.' },
    },
    {
      question: { zh: '为什么 0.1 + 0.2 不等于 0.3？', en: 'Why is 0.1 + 0.2 not exactly 0.3?' },
      answer: {
        zh: '这是 IEEE-754 双精度浮点的固有误差。结果会按 12 位有效数字展示以隐藏噪声。',
        en: 'That is inherent to IEEE-754 double precision. The result is displayed with 12 significant digits to hide the noise.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '表达式' : 'Expression'">
      <input
        v-model="expression"
        class="tb-input calc__input"
        :placeholder="'2 * (3 + 4) ^ 2 - sqrt(81)'"
        spellcheck="false"
        @keydown.enter="run"
      />
      <div class="calc__display" :class="{ 'calc__display--error': error }">
        <span v-if="error">{{ error }}</span>
        <span v-else-if="result" class="calc__value">{{ result }}</span>
        <span v-else class="calc__idle">= ?</span>
        <CopyButton v-if="result" :text="result" small />
      </div>
    </TerminalPanel>

    <div class="calc__keys">
      <button v-for="key in KEYS.flat()" :key="key" type="button" class="tb-btn calc__key" @click="append(key)">
        {{ key }}
      </button>
      <button type="button" class="tb-btn calc__key" @click="backspace">⌫</button>
      <button type="button" class="tb-btn calc__key tb-btn--danger" @click="clear">{{ t('common.clear') }}</button>
      <button type="button" class="tb-btn calc__key tb-btn--primary" @click="run">=</button>
    </div>

    <TerminalPanel v-if="history.length" :title="locale === 'zh' ? '历史' : 'History'" class="panel">
      <ul class="history">
        <li v-for="(entry, index) in history" :key="index">
          <code>{{ entry.expression }}</code>
          <span>=</span>
          <strong>{{ entry.value }}</strong>
        </li>
      </ul>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.calc__input {
  font-size: 15px;
}

.calc__display {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 11px;
  padding: 11px 13px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  font-family: var(--tb-font-mono);
  min-height: 46px;
}

.calc__display--error {
  border-color: rgba(255, 82, 99, 0.5);
  color: var(--tb-danger);
  font-size: 12.5px;
}

.calc__value {
  font-size: 19px;
  color: var(--tb-accent);
}

.calc__idle {
  color: var(--tb-text-dim);
}

.calc__keys {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 7px;
  margin-top: 14px;
}

.calc__key {
  padding: 9px 0;
  font-size: 12.5px;
}

.panel {
  margin-top: 14px;
}

.history {
  list-style: none;
  margin: 0;
  padding: 0;
}

.history li {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 5px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.history li:last-child {
  border-bottom: 0;
}

.history code {
  flex: 1;
  color: var(--tb-text);
}

.history strong {
  color: var(--tb-accent);
}

@media (max-width: 620px) {
  .calc__keys {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>