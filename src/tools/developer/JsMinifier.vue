<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { minifyJavaScript, type MinifyResult } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)
const report = ref<MinifyResult | null>(null)

const sample = `// Utility helpers
function greet(name) {
  const message = "Hello, " + name;
  /* log for debugging */
  console.log(message);
  return message;
}

const re = /a\\/b/g;
greet("ToolBox");

export default greet;`

function compress() {
  error.value = ''
  report.value = null
  if (!input.value.trim()) return tool.value?.setOutput('')
  try {
    const result = minifyJavaScript(input.value)
    report.value = result
    tool.value?.setOutput(result.code)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const stats = computed(() => report.value)

const help = {
  usage: {
    zh: '压缩会移除注释与冗余空白，并保留字符串、模板字符串和正则字面量原样。整个过程不会执行你的代码，只做词法层面的处理。',
    en: 'Minify removes comments and redundant whitespace while preserving strings, template literals and regex literals verbatim. Your code is never executed — only tokenized.',
  },
  faq: [
    {
      question: { zh: '会混淆变量名吗？', en: 'Does it rename variables?' },
      answer: {
        zh: '不会。改名需要完整的作用域分析，本工具刻意不做，以免改变运行时行为。',
        en: 'No. Renaming needs full scope analysis, which this tool deliberately avoids so runtime behaviour cannot change.',
      },
    },
    {
      question: { zh: '为什么压缩率不如 Terser？', en: 'Why is the result larger than Terser?' },
      answer: {
        zh: '因为我们只做安全变换（去注释、去空白）。要获得极限压缩请在生产构建中使用 Terser 或 esbuild。',
        en: 'Because only safe transforms are applied. For maximum compression use Terser or esbuild in your production build.',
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
      input-label="JavaScript"
      output-label="Minified"
      placeholder="function add(a, b) { return a + b }"
      filename="output.min.js"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; compress()">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="compress">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
      </template>
      <template #below>
        <div v-if="stats" class="stats">
          <span>{{ stats.originalSize }} → {{ stats.minifiedSize }} bytes</span>
          <span class="stats__saved">-{{ stats.savedPercent }}%</span>
        </div>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.stats {
  display: flex;
  gap: 14px;
  margin-top: 10px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.stats__saved {
  color: var(--tb-accent);
}
</style>