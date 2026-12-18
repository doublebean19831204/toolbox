<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import YAML from 'yaml'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample = 'name: ToolBox\nversion: 1.0\ntools:\n  - id: DEV-001\n    name: JSON Formatter\n  - id: DEV-003\n    name: YAML Formatter'

function format() {
  error.value = ''
  if (!input.value.trim()) return tool.value?.setOutput('')
  try {
    tool.value?.setOutput(YAML.stringify(YAML.parse(input.value), { indent: 2, lineWidth: 0 }))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function toJson() {
  error.value = ''
  try {
    tool.value?.setOutput(JSON.stringify(YAML.parse(input.value), null, 2))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function fromJson() {
  error.value = ''
  try {
    tool.value?.setOutput(YAML.stringify(JSON.parse(input.value), { indent: 2, lineWidth: 0 }))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const help = {
  usage: {
    zh: '粘贴 YAML 后点击「格式化」按标准缩进重排。也可以把 YAML 转成 JSON，或把 JSON 转成 YAML。',
    en: 'Paste YAML and press Format to re-indent it. You can also convert YAML to JSON or JSON to YAML.',
  },
  faq: [
    {
      question: { zh: '是否支持多文档 YAML？', en: 'Does it support multi-document YAML?' },
      answer: {
        zh: '支持解析，但格式化输出会合并为单文档。多文档场景请分段处理。',
        en: 'Parsing works, but formatting collapses to a single document. Process each document separately.',
      },
    },
    {
      question: { zh: '锚点与别名会保留吗？', en: 'Are anchors and aliases preserved?' },
      answer: {
        zh: '会展开为实际值再输出，不保留锚点引用，避免输出依赖阅读顺序。',
        en: 'They are expanded to concrete values so the output never depends on reading order.',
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
      input-label="YAML / JSON"
      output-label="YAML / JSON"
      placeholder="key: value"
      filename="formatted.yaml"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; format()">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="format">{{ locale === 'zh' ? '格式化' : 'Format' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="toJson">→ JSON</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="fromJson">JSON →</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>