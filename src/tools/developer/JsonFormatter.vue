<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatJson, minifyJson } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const indent = ref(2)
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample = '{"name":"ToolBox","version":"1.0","tools":60,"tags":["cyber","terminal"],"nested":{"enabled":true,"count":3}}'

function run() {
  error.value = ''
  if (!input.value.trim()) {
    tool.value?.setOutput('')
    return
  }
  try {
    tool.value?.setOutput(formatJson(input.value, indent.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function compress() {
  error.value = ''
  try {
    tool.value?.setOutput(minifyJson(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function loadSample() {
  input.value = sample
  run()
}

const help = {
  usage: {
    zh: '粘贴 JSON 后点击「执行」即可美化输出。选择「压缩」可移除去掉所有换行与缩进，适合放入请求体。语法错误会显示具体行列位置。',
    en: 'Paste JSON and press Run to pretty-print. Use Minify to strip whitespace for request bodies. Syntax errors report the exact line and column.',
  },
  faq: [
    {
      question: { zh: '为什么提示 U+2028 之类的字符错误？', en: 'Why do I get an error about U+2028?' },
      answer: {
        zh: 'JSON 标准不允许字符串中出现未转义的控制字符。请把该字符转义为 \\u2028。',
        en: 'JSON forbids raw control characters inside strings. Escape it as \\u2028.',
      },
    },
    {
      question: { zh: '会保留键的顺序吗？', en: 'Is key order preserved?' },
      answer: {
        zh: '会。输出按原始输入顺序保留键，除非输入本身是数字键对象（JavaScript 会对整数键排序）。',
        en: 'Yes. Keys keep their input order, except integer-like keys, which JavaScript sorts numerically.',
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
      input-label="JSON"
      output-label="Formatted JSON"
      placeholder='{"key":"value"}'
      filename="formatted.json"
      :error="error"
    >
      <template #input-actions>
        <label class="inline">
          {{ t('common.options') }}
          <select v-model.number="indent" class="tb-select indent" @change="run">
            <option :value="2">2 spaces</option>
            <option :value="4">4 spaces</option>
            <option :value="1">1 space</option>
          </select>
        </label>
        <button type="button" class="tb-btn tb-btn--sm" @click="compress">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="loadSample">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.inline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.indent {
  width: auto;
  padding: 4px 8px;
  font-size: 11.5px;
}
</style>