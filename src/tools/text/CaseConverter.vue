<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { convertCase, type CaseMode } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const mode = ref<CaseMode>('upper')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(convertCase(input.value, mode.value))
}

const modes: Array<{ value: CaseMode; zh: string; en: string }> = [
  { value: 'upper', zh: '全部大写', en: 'UPPER CASE' },
  { value: 'lower', zh: '全部小写', en: 'lower case' },
  { value: 'title', zh: 'Title Case', en: 'Title Case' },
  { value: 'sentence', zh: 'Sentence case', en: 'Sentence case' },
  { value: 'camel', zh: 'camelCase', en: 'camelCase' },
  { value: 'pascal', zh: 'PascalCase', en: 'PascalCase' },
  { value: 'snake', zh: 'snake_case', en: 'snake_case' },
  { value: 'kebab', zh: 'kebab-case', en: 'kebab-case' },
  { value: 'constant', zh: 'CONSTANT_CASE', en: 'CONSTANT_CASE' },
]

const help = {
  usage: {
    zh: '除大小写外还提供命名风格转换。驼峰类转换会先把单词语义拆分（识别 camelCase、空格、下划线、连字符），再按目标风格重组。',
    en: 'Beyond case changes this converts naming styles. Camel-style conversions first split words (recognizing camelCase, spaces, underscores and hyphens), then re-join them.',
  },
  faq: [
    {
      question: { zh: '中文内容会受影响吗？', en: 'Are Chinese characters affected?' },
      answer: {
        zh: '不会改变汉字本身。中文常作为独立片段被保留在结果中。',
        en: 'Chinese glyphs are never altered; they simply pass through as their own segment.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Converted" placeholder="hello world" :live="false">
      <template #input-actions>
        <select v-model="mode" class="tb-select sel">
          <option v-for="item in modes" :key="item.value" :value="item.value">{{ item[locale] }}</option>
        </select>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.sel {
  width: auto;
  padding: 4px 8px;
  font-size: 11.5px;
}
</style>