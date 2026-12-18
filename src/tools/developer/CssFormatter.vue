<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatCss, minifyCss } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample = '.card{display:flex;gap:12px;border:1px solid #24313d}.card:hover{border-color:#39ff88}@media (max-width:600px){.card{flex-direction:column}}'

function apply(fn: (value: string) => string) {
  error.value = ''
  if (!input.value.trim()) return tool.value?.setOutput('')
  try {
    tool.value?.setOutput(fn(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function sizeReport(value: string) {
  const before = new Blob([input.value]).size
  const after = new Blob([value]).size
  return `${before} → ${after} bytes`
}

const help = {
  usage: {
    zh: '格式化按选择器层级缩进，并检查花括号是否成对；不配对会直接报错。压缩会删除注释、折叠空白并去掉值两侧空格。',
    en: 'Format indents by selector depth and verifies brace balance, raising an error if they do not match. Minify strips comments, collapses whitespace and trims value padding.',
  },
  faq: [
    {
      question: { zh: '压缩会破坏 calc() 吗？', en: 'Will minify break calc()?' },
      answer: {
        zh: '不会。只删除括号、冒号、分号、逗号两侧的空格，calc() 内的 + - * / 运算符空格保持原样。',
        en: 'No. Only padding around braces, colons, semicolons, commas and combinators is removed, so operators inside calc() keep their required spacing.',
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
      input-label="CSS"
      output-label="CSS"
      placeholder=".a{color:red}"
      filename="styles.css"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; apply((v) => formatCss(v))">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="apply((v) => formatCss(v))">{{ locale === 'zh' ? '格式化' : 'Format' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="apply(minifyCss)">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
      </template>
      <template #below>
        <p v-if="tool?.output" class="tb-hint size">{{ sizeReport(tool.output) }}</p>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.size {
  margin: 10px 0 0;
  font-family: var(--tb-font-mono);
}
</style>