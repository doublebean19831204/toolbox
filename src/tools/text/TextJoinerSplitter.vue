<script setup lang="ts">
import { ref } from 'vue'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { joinLines, splitText } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const input = ref('')
const delimiter = ref(', ')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const help = {
  usage: {
    zh: '合并会把每行拼接为一行，用自定义分隔符连接并去掉空行；拆分则按分隔符切开并按行输出。分隔符支持 \\n、\\t 转义。',
    en: 'Join collapses lines into one string using your delimiter (blank lines dropped); Split breaks on the delimiter and emits one line per part. \\n and \\t escapes are supported in the delimiter.',
  },
  faq: [
    {
      question: { zh: '可以用多字符分隔符吗？', en: 'Can the delimiter be multiple characters?' },
      answer: { zh: '可以，例如 " || " 或 "、"。', en: 'Yes, for example " || " or "、".' },
    },
  ],
}

function resolveDelimiter(): string {
  return delimiter.value.replace(/\\n/g, '\n').replace(/\\t/g, '\t')
}

function joinResolved() {
  tool.value?.setOutput(joinLines(input.value, resolveDelimiter()))
}

function splitResolved() {
  tool.value?.setOutput(splitText(input.value, resolveDelimiter()))
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Lines" output-label="Result" placeholder="one&#10;two&#10;three" :live="false">
      <template #before-input>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '分隔符' : 'Delimiter' }}</span>
          <input v-model="delimiter" class="tb-input" spellcheck="false" />
        </label>
      </template>
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="joinResolved">{{ locale === 'zh' ? '合并为一行' : 'Join' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="splitResolved">{{ locale === 'zh' ? '拆分到多行' : 'Split' }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.field {
  display: block;
  margin-bottom: 10px;
}
</style>