<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const pattern = ref('(\\w+)@(\\w+)\\.com')
const flags = ref('gi')
const text = ref('Contact: dev@example.com, ops@toolbox.com')
const replacement = ref('$1 [at] $2.com')
const error = ref('')

interface MatchRow {
  index: number
  value: string
  groups: string[]
  named: Record<string, string>
}

/** 50 ms budget: the loop yields when the input or pattern explodes. */
const TIME_BUDGET_MS = 50

const matches = computed<MatchRow[]>(() => {
  error.value = ''
  if (!pattern.value) return []

  let regex: RegExp
  try {
    regex = new RegExp(pattern.value, flags.value.includes('g') ? flags.value : `${flags.value}g`)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
    return []
  }

  const rows: MatchRow[] = []
  const started = performance.now()
  let match: RegExpExecArray | null

  while ((match = regex.exec(text.value)) !== null) {
    rows.push({
      index: match.index,
      value: match[0],
      groups: match.slice(1).map((group) => group ?? ''),
      named: match.groups ? { ...match.groups } : {},
    })
    if (match[0] === '') regex.lastIndex += 1
    if (rows.length >= 1000) break
    if (performance.now() - started > TIME_BUDGET_MS) {
      error.value =
        props.locale === 'zh'
          ? '匹配超过 50ms 已中断：请检查是否存在灾难性回溯'
          : 'Matching exceeded 50 ms and was aborted — check for catastrophic backtracking'
      break
    }
  }
  return rows
})

const replaced = computed(() => {
  try {
    const regex = new RegExp(pattern.value, flags.value)
    return text.value.replace(regex, replacement.value)
  } catch {
    return ''
  }
})

const samples = [
  { label: 'Email', pattern: '(\\w+)@(\\w+)\\.com', flags: 'gi' },
  { label: 'Date', pattern: '(\\d{4})-(\\d{2})-(\\d{2})', flags: 'g' },
  { label: 'Hex color', pattern: '#([0-9a-f]{6})', flags: 'gi' },
  { label: 'Named group', pattern: '(?<user>\\w+)@(?<domain>[\\w.]+)', flags: 'g' },
]

function useSample(sample: (typeof samples)[number]) {
  pattern.value = sample.pattern
  flags.value = sample.flags
}

const help = {
  usage: {
    zh: '输入正则与测试文本即可实时看到匹配结果、捕获组与替换效果。默认加上 g 标志以返回全部匹配。匹配超过 50ms 会自动中断，避免页面卡死。',
    en: 'Enter a pattern and test text to see matches, capture groups and replacement live. The g flag is added automatically. Matching aborts after 50 ms to keep the page responsive.',
  },
  faq: [
    {
      question: { zh: '为什么没有匹配结果？', en: 'Why are there no matches?' },
      answer: {
        zh: '请检查是否误开启了 i 标志（会忽略大小写），或使用了不受支持的语法。错误信息会显示在结果区上方。',
        en: 'Check whether the i flag is off, or whether you used unsupported syntax. Errors are shown above the results.',
      },
    },
    {
      question: { zh: '什么是灾难性回溯？', en: 'What is catastrophic backtracking?' },
      answer: {
        zh: '形如 (a+)+$ 的嵌套量词在长文本上会导致指数级回溯。本工具用时间预算中断匹配，生产代码里应改写这种正则。',
        en: 'Nested quantifiers like (a+)+$ cause exponential backtracking. This tool aborts on a time budget, but production regexes should be rewritten.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '正则表达式' : 'Pattern'">
      <div class="row">
        <span class="slash">/</span>
        <input v-model="pattern" class="tb-input mono" spellcheck="false" :aria-label="t('common.input')" />
        <span class="slash">/</span>
        <input v-model="flags" class="tb-input flags mono" spellcheck="false" aria-label="flags" />
      </div>
      <div class="samples">
        <button v-for="sample in samples" :key="sample.label" type="button" class="tb-btn tb-btn--sm" @click="useSample(sample)">
          {{ sample.label }}
        </button>
      </div>
    </TerminalPanel>

    <div class="grid">
      <TerminalPanel :title="locale === 'zh' ? '测试文本' : 'Test text'">
        <textarea v-model="text" class="tb-textarea" rows="9" spellcheck="false" />
      </TerminalPanel>

      <TerminalPanel :title="locale === 'zh' ? '匹配结果' : 'Matches'">
        <p v-if="error" class="tb-error">{{ error }}</p>
        <p v-else-if="!matches.length" class="tb-hint">{{ locale === 'zh' ? '没有匹配' : 'No matches' }}</p>
        <ul v-else class="matches">
          <li v-for="(match, index) in matches" :key="index" class="matches__row">
            <span class="matches__idx">#{{ index + 1 }} @{{ match.index }}</span>
            <code class="matches__value">{{ match.value }}</code>
            <span v-if="match.groups.length" class="matches__groups">
              <em v-for="(group, groupIndex) in match.groups" :key="groupIndex">${{ groupIndex + 1 }}={{ group }}</em>
            </span>
            <span v-if="Object.keys(match.named).length" class="matches__named">
              <em v-for="(value, key) in match.named" :key="key">{{ key }}={{ value }}</em>
            </span>
          </li>
        </ul>
      </TerminalPanel>
    </div>

    <TerminalPanel :title="locale === 'zh' ? '替换预览' : 'Replace preview'" class="replace">
      <template #actions>
        <CopyButton :text="replaced" small />
      </template>
      <input v-model="replacement" class="tb-input" :aria-label="'replacement'" />
      <pre class="replace__out">{{ replaced }}</pre>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mono {
  font-family: var(--tb-font-mono);
}

.slash {
  font-family: var(--tb-font-mono);
  color: var(--tb-accent);
}

.flags {
  width: 80px;
  flex: 0 0 auto;
}

.samples {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-top: 14px;
}

.matches {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 240px;
  overflow: auto;
}

.matches__row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.matches__idx {
  color: var(--tb-text-dim);
  font-size: 10.5px;
}

.matches__value {
  color: var(--tb-accent);
  word-break: break-all;
}

.matches__groups em,
.matches__named em {
  font-style: normal;
  margin-right: 8px;
  color: var(--tb-cyan);
  font-size: 11px;
}

.replace {
  margin-top: 14px;
}

.replace__out {
  margin: 10px 0 0;
  padding: 10px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--tb-text);
}

@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>