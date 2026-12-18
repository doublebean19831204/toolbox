<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { removeEmptyLines } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const trimLines = ref(true)
const collapseSpaces = ref(false)
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(removeEmptyLines(input.value, { trimLines: trimLines.value, collapseSpaces: collapseSpaces.value }))
}

const help = {
  usage: {
    zh: '默认删除所有空行并去掉行尾空白。开启「去掉行首尾空格」会同时清理缩进；开启「合并多余空格」会把连续空格压缩成一个。',
    en: 'By default every blank line and trailing space is removed. Enable Trim to also strip indentation, and Collapse spaces to shrink runs of spaces to one.',
  },
  faq: [
    {
      question: { zh: '会清理代码缩进吗？', en: 'Will it destroy code indentation?' },
      answer: {
        zh: '只有勾选「去掉行首尾空格」才会。处理代码时请保持该选项关闭。',
        en: 'Only if Trim is enabled. Keep it off when cleaning code.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Cleaned" placeholder="line one&#10;&#10;line   two  " :live="false">
      <template #input-actions>
        <label class="tb-checkbox"><input v-model="trimLines" type="checkbox" />{{ locale === 'zh' ? '去掉行首尾空格' : 'Trim lines' }}</label>
        <label class="tb-checkbox"><input v-model="collapseSpaces" type="checkbox" />{{ locale === 'zh' ? '合并多余空格' : 'Collapse spaces' }}</label>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>