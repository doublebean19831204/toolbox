<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatHtml, minifyHtml } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample = '<div class="card"><h2>ToolBox</h2><p>Local-first tools.<br><img src="a.png"></p></div>'

function apply(fn: (value: string) => string) {
  error.value = ''
  if (!input.value.trim()) return tool.value?.setOutput('')
  try {
    tool.value?.setOutput(fn(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const help = {
  usage: {
    zh: '美化会按标签层级缩进，自动识别 br、img、input 等自闭合标签。压缩会去掉注释（保留条件注释）并折叠空白。所有内容都当作文本处理，不会执行其中的脚本。',
    en: 'Format indents by tag depth and understands void elements such as br, img and input. Minify strips comments (keeping conditional comments) and collapses whitespace. Everything is treated as text; scripts are never executed.',
  },
  faq: [
    {
      question: { zh: '会渲染我粘贴的 HTML 吗？', en: 'Will my pasted HTML be rendered?' },
      answer: {
        zh: '不会。内容只显示在纯文本区域中，不会被注入页面，因此不存在 XSS 风险。',
        en: 'No. Output is shown in a plain textarea and never injected into the page, so there is no XSS risk.',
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
      input-label="HTML"
      output-label="HTML"
      placeholder="<div><p>hello</p></div>"
      filename="formatted.html"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; apply((v) => formatHtml(v))">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="apply((v) => formatHtml(v))">{{ locale === 'zh' ? '美化' : 'Format' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="apply(minifyHtml)">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>