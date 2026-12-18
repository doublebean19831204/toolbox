<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { removeDuplicateLines } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const ignoreCase = ref(false)
const trim = ref(false)
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(removeDuplicateLines(input.value, { ignoreCase: ignoreCase.value, trim: trim.value }))
}

const help = {
  usage: {
    zh: '按行去重，保留每行首次出现的位置。勾选「忽略大小写」时 Foo 与 foo 视为重复；勾选「忽略首尾空格」时 " a" 与 "a" 视为重复（输出的仍是首次出现的原始行）。',
    en: 'Removes duplicate lines, keeping the first occurrence. With Ignore case, Foo and foo are duplicates; with Trim, " a" and "a" match. The original first occurrence is kept.',
  },
  faq: [
    {
      question: { zh: '会改变行顺序吗？', en: 'Does it reorder lines?' },
      answer: { zh: '不会。输出严格保持首次出现的顺序。', en: 'No. Output preserves first-seen order exactly.' },
    },
    {
      question: { zh: '空行会被去掉吗？', en: 'Are blank lines removed?' },
      answer: {
        zh: '只保留第一个空行，其余重复空行会被删除。若要清空所有空行，请使用「空行清理」工具。',
        en: 'Only the first blank line survives; later duplicates are dropped. Use the Empty Line Remover to delete all blank lines.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Unique lines" placeholder="one&#10;two&#10;one" :live="false">
      <template #input-actions>
        <label class="tb-checkbox"><input v-model="ignoreCase" type="checkbox" />{{ locale === 'zh' ? '忽略大小写' : 'Ignore case' }}</label>
        <label class="tb-checkbox"><input v-model="trim" type="checkbox" />{{ locale === 'zh' ? '忽略首尾空格' : 'Ignore surrounding spaces' }}</label>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>