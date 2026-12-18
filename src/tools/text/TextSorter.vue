<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { sortLines, type SortMode } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const mode = ref<SortMode>('alpha')
const descending = ref(false)
const caseSensitive = ref(false)
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(
    sortLines(input.value, { mode: mode.value, descending: descending.value, caseSensitive: caseSensitive.value }),
  )
}

const modes: Array<{ value: SortMode; zh: string; en: string }> = [
  { value: 'alpha', zh: '字母顺序', en: 'Alphabetical' },
  { value: 'natural', zh: '自然排序', en: 'Natural' },
  { value: 'numeric', zh: '按数值', en: 'Numeric' },
  { value: 'length', zh: '按长度', en: 'By length' },
]

const help = {
  usage: {
    zh: '自然排序会把 item2 排在 item10 前面；按数值会提取行内数字比较；按长度先比长度再用字母顺序打破平局。',
    en: 'Natural sort puts item2 before item10; Numeric compares extracted numbers; By length compares lengths and breaks ties alphabetically.',
  },
  faq: [
    {
      question: { zh: '空行会被排序到哪里？', en: 'Where do blank lines end up?' },
      answer: { zh: '空行参与排序，通常排在最前面（升序）。', en: 'Blank lines are sorted too and usually land first in ascending order.' },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Lines" output-label="Sorted" placeholder="item10&#10;item2" :live="false">
      <template #input-actions>
        <select v-model="mode" class="tb-select sel">
          <option v-for="item in modes" :key="item.value" :value="item.value">{{ item[locale] }}</option>
        </select>
        <label class="tb-checkbox"><input v-model="descending" type="checkbox" />{{ locale === 'zh' ? '降序' : 'Descending' }}</label>
        <label class="tb-checkbox"><input v-model="caseSensitive" type="checkbox" />{{ locale === 'zh' ? '区分大小写' : 'Case sensitive' }}</label>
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