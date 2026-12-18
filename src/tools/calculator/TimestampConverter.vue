<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { guessTimestampUnit, timestampInfo, type TimestampInfo } from '@/core/calc'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const timestamp = ref(String(Math.floor(Date.now() / 1000)))
const unit = ref<'s' | 'ms'>(guessTimestampUnit(Number(timestamp.value)))
const info = ref<TimestampInfo | null>(null)
const error = ref('')

const dateInput = ref(new Date().toISOString().slice(0, 16))
const dateResult = ref<{ seconds: number; milliseconds: number } | null>(null)

function convertTimestamp() {
  error.value = ''
  info.value = null
  try {
    const value = Number(timestamp.value.trim())
    if (!Number.isFinite(value)) throw new Error(props.locale === 'zh' ? '请输入数字时间戳' : 'Enter a numeric timestamp')
    unit.value = guessTimestampUnit(value)
    info.value = timestampInfo(value, unit.value)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function convertDate() {
  error.value = ''
  dateResult.value = null
  const date = new Date(dateInput.value)
  if (Number.isNaN(date.getTime())) {
    error.value = props.locale === 'zh' ? '日期格式无效' : 'Invalid date'
    return
  }
  dateResult.value = { seconds: Math.floor(date.getTime() / 1000), milliseconds: date.getTime() }
}

function now() {
  timestamp.value = String(Math.floor(Date.now() / 1000))
  convertTimestamp()
}

const rows = () => {
  const current = info.value
  if (!current) return []
  return [
    { label: props.locale === 'zh' ? '秒' : 'Seconds', value: String(current.seconds) },
    { label: props.locale === 'zh' ? '毫秒' : 'Milliseconds', value: String(current.milliseconds) },
    { label: 'ISO 8601', value: current.iso },
    { label: 'UTC', value: current.utc },
    { label: props.locale === 'zh' ? '本地时间' : 'Local', value: current.local },
    { label: props.locale === 'zh' ? '相对时间' : 'Relative', value: current.relative },
  ]
}

const help = {
  usage: {
    zh: '输入时间戳会自动判断秒或毫秒（大于 1e11 视为毫秒）。反向输入日期时间可得到时间戳。所有转换都使用浏览器本地时区显示。',
    en: 'A timestamp is auto-detected as seconds or milliseconds (above 1e11 is treated as ms). Entering a date-time yields its timestamp. All display uses your browser locale.',
  },
  faq: [
    {
      question: { zh: '为什么本地时间与服务器不同？', en: 'Why does local time differ from the server?' },
      answer: {
        zh: '本地时间按你设备的时区换算，UTC 行才是与服务器一致的表示。',
        en: 'Local time is rendered in your device timezone; the UTC row is the server-aligned representation.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '时间戳 → 日期' : 'Timestamp → date'">
      <div class="row">
        <input v-model="timestamp" class="tb-input" spellcheck="false" @keydown.enter="convertTimestamp" />
        <button type="button" class="tb-btn" @click="now">{{ locale === 'zh' ? '现在' : 'Now' }}</button>
        <button type="button" class="tb-btn tb-btn--primary" @click="convertTimestamp">{{ t('common.run') }}</button>
      </div>

      <p v-if="error" class="tb-error">{{ error }}</p>

      <dl v-else-if="info" class="facts">
        <div v-for="row in rows()" :key="row.label" class="facts__row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </TerminalPanel>

    <TerminalPanel :title="locale === 'zh' ? '日期 → 时间戳' : 'Date → timestamp'" class="panel">
      <template #actions>
        <CopyButton v-if="dateResult" :text="String(dateResult.seconds)" small />
      </template>
      <div class="row">
        <input v-model="dateInput" class="tb-input" type="datetime-local" />
        <button type="button" class="tb-btn tb-btn--primary" @click="convertDate">{{ t('common.run') }}</button>
      </div>
      <p v-if="dateResult" class="result">
        {{ dateResult.seconds }} <span class="dim">s</span> · {{ dateResult.milliseconds }} <span class="dim">ms</span>
      </p>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
}

.row > input {
  flex: 1;
  min-width: 180px;
}

.facts {
  margin: 14px 0 0;
}

.facts__row {
  display: flex;
  gap: 14px;
  padding: 6px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.facts__row:last-child {
  border-bottom: 0;
}

.facts dt {
  flex: 0 0 130px;
  color: var(--tb-text-dim);
}

.facts dd {
  margin: 0;
  color: var(--tb-text);
  word-break: break-all;
}

.panel {
  margin-top: 14px;
}

.result {
  margin: 13px 0 0;
  font-family: var(--tb-font-mono);
  font-size: 15px;
  color: var(--tb-accent);
}

.dim {
  font-size: 11px;
  color: var(--tb-text-dim);
}
</style>