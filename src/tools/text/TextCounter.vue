<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ToolHelp from '@/components/ToolHelp.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import { analyzeText } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const stats = computed(() => analyzeText(input.value))

const rows = computed(() => [
  { label: props.locale === 'zh' ? '字符数（含空格）' : 'Characters (with spaces)', value: stats.value.characters },
  { label: props.locale === 'zh' ? '字符数（不含空格）' : 'Characters (no spaces)', value: stats.value.charactersNoSpaces },
  { label: props.locale === 'zh' ? '单词数' : 'Words', value: stats.value.words },
  { label: props.locale === 'zh' ? '行数' : 'Lines', value: stats.value.lines },
  { label: props.locale === 'zh' ? '段落数' : 'Paragraphs', value: stats.value.paragraphs },
  { label: props.locale === 'zh' ? '中文字符' : 'CJK characters', value: stats.value.cjk },
  { label: props.locale === 'zh' ? '拉丁字母' : 'Latin letters', value: stats.value.latin },
  { label: props.locale === 'zh' ? '数字' : 'Digits', value: stats.value.digits },
  { label: props.locale === 'zh' ? '空白字符' : 'Whitespace', value: stats.value.spaces },
  { label: props.locale === 'zh' ? 'UTF-8 字节' : 'UTF-8 bytes', value: stats.value.bytes },
])

const help = {
  usage: {
    zh: '粘贴文本即可实时统计。单词数按空白分隔；段落数按空行分隔；UTF-8 字节数是内容真实上传大小时的字节长度。',
    en: 'Paste text for live statistics. Words are split on whitespace, paragraphs on blank lines, and UTF-8 bytes report the real payload size.',
  },
  faq: [
    {
      question: { zh: '为什么中文字符也算单词？', en: 'Why are Chinese characters counted as words?' },
      answer: {
        zh: '不会。中文按字符统计到「中文字符」一栏，单词数只统计被空白分隔的片段。',
        en: 'They are not. CJK glyphs go into their own counter; the word count only counts whitespace-separated chunks.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '文本' : 'Text'">
      <textarea v-model="input" class="tb-textarea" rows="12" :placeholder="t('common.input')" spellcheck="false" />
    </TerminalPanel>

    <div class="stats">
      <div v-for="row in rows" :key="row.label" class="stat">
        <span class="stat__value">{{ row.value.toLocaleString() }}</span>
        <span class="stat__label">{{ row.label }}</span>
      </div>
    </div>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 11px 13px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-surface);
}

.stat__value {
  font-family: var(--tb-font-mono);
  font-size: 18px;
  color: var(--tb-accent);
}

.stat__label {
  font-size: 11.5px;
  color: var(--tb-text-dim);
}
</style>