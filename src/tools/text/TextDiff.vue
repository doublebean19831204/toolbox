<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { diffLines, summarizeDiff, type DiffLine } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const left = ref('alpha\nbravo\ncharlie')
const right = ref('alpha\nbravo changed\ncharlie\ndelta')
const error = ref('')

const result = computed<{ lines: DiffLine[]; summary: ReturnType<typeof summarizeDiff> } | null>(() => {
  error.value = ''
  try {
    const lines = diffLines(left.value, right.value)
    return { lines, summary: summarizeDiff(lines) }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
    return null
  }
})

const help = {
  usage: {
    zh: '左右各粘贴一段文本，差异会以行级形式展示：绿色为新增，红色为删除，灰色为相同。两侧各最多 4000 行。',
    en: 'Paste text on both sides for a line-level diff: green additions, red removals, grey unchanged. Each side is capped at 4000 lines.',
  },
  faq: [
    {
      question: { zh: '支持字符级差异吗？', en: 'Is character-level diff supported?' },
      answer: {
        zh: '本版只做行级差异。若需字符级，可先把文本按句子或标点断行后再比较。',
        en: 'This version is line-level only. Split the text by sentence or punctuation first if you need finer granularity.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <div class="inputs">
      <TerminalPanel :title="locale === 'zh' ? '原始文本' : 'Original'">
        <textarea v-model="left" class="tb-textarea" rows="8" spellcheck="false" />
      </TerminalPanel>
      <TerminalPanel :title="locale === 'zh' ? '对比文本' : 'Changed'">
        <textarea v-model="right" class="tb-textarea" rows="8" spellcheck="false" />
      </TerminalPanel>
    </div>

    <TerminalPanel :title="locale === 'zh' ? '差异' : 'Diff'" class="output">
      <template #actions>
        <span v-if="result" class="summary">
          <em class="summary__add">+{{ result.summary.added }}</em>
          <em class="summary__del">-{{ result.summary.removed }}</em>
          <em>{{ result.summary.unchanged }}</em>
        </span>
      </template>
      <p v-if="error" class="tb-error">{{ error }}</p>
      <div v-else-if="result" class="diff">
        <div v-for="(line, index) in result.lines" :key="index" class="diff__line" :class="`diff__line--${line.type}`">
          <span class="diff__sign">{{ line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ' }}</span>
          <span class="diff__text">{{ line.value || '\u00a0' }}</span>
        </div>
      </div>
      <p v-else class="tb-hint">{{ t('common.empty') }}</p>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.output {
  margin-top: 14px;
}

.summary {
  display: flex;
  gap: 10px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.summary em {
  font-style: normal;
}

.summary__add {
  color: var(--tb-accent);
}

.summary__del {
  color: var(--tb-danger);
}

.diff {
  max-height: 340px;
  overflow: auto;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  line-height: 1.5;
}

.diff__line {
  display: flex;
  gap: 8px;
  padding: 1px 4px;
  border-radius: 3px;
  white-space: pre-wrap;
  word-break: break-word;
}

.diff__line--add {
  background: rgba(57, 255, 136, 0.1);
  color: var(--tb-accent);
}

.diff__line--remove {
  background: rgba(255, 82, 99, 0.1);
  color: var(--tb-danger);
}

.diff__line--equal {
  color: var(--tb-text-dim);
}

.diff__sign {
  flex: 0 0 10px;
  opacity: 0.7;
}

@media (max-width: 860px) {
  .inputs {
    grid-template-columns: 1fr;
  }
}
</style>