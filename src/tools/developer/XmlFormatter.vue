<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatXml, minifyXml } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample = '<?xml version="1.0" encoding="UTF-8"?><tools><category code="DEV"><tool id="DEV-001">JSON Formatter</tool></category></tools>'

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
    zh: '支持美化与压缩。解析时会校验标签闭合情况，标签不匹配或注释未闭合会直接报错，不会输出半成品。',
    en: 'Supports pretty-print and minify. Tag balance is validated; mismatched or unclosed tags raise an error instead of emitting partial output.',
  },
  faq: [
    {
      question: { zh: '支持 DTD 或 XSD 校验吗？', en: 'Does it validate against a DTD or XSD?' },
      answer: {
        zh: '不校验。本工具只做结构（标签层级）检查，不加载外部 DTD，也不会请求网络。',
        en: 'No. It only checks structural tag nesting; external DTDs are never fetched.',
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
      input-label="XML"
      output-label="XML"
      placeholder="<root><item>value</item></root>"
      filename="formatted.xml"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; apply((v) => formatXml(v))">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="apply((v) => formatXml(v))">{{ locale === 'zh' ? '美化' : 'Format' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="apply(minifyXml)">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>