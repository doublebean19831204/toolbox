<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { addToDate, differenceBetween, isLeapYear, parseIsoDate } from '@/core/calc'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const today = new Date().toISOString().slice(0, 10)
const start = ref(today)
const end = ref(today)
const amount = ref(30)
const unit = ref<'day' | 'week' | 'month' | 'year'>('day')
const error = ref('')

const diff = computed(() => {
  error.value = ''
  try {
    return differenceBetween(parseIsoDate(start.value), parseIsoDate(end.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
    return null
  }
})

const shifted = computed(() => {
  try {
    return addToDate(parseIsoDate(start.value), amount.value, unit.value)
  } catch {
    return null
  }
})

const leap = computed(() => {
  const year = Number(start.value.slice(0, 4))
  return Number.isFinite(year) ? isLeapYear(year) : false
})

const help = {
  usage: {
    zh: '日期差显示天数、周数、月数、年数与工作日（不含周末，未考虑法定节假日）。日期加减可按天、周、月、年推移。',
    en: 'The difference shows days, weeks, months, years and working days (weekends excluded, public holidays not modelled). The shift section moves a date by days, weeks, months or years.',
  },
  faq: [
    {
      question: { zh: '工作日算不算节假日？', en: 'Do working days skip holidays?' },
      answer: {
        zh: '不算节假日。不同地区节假日差异很大，本工具刻意不做假设。',
        en: 'No. Holiday calendars vary wildly by region, so this tool deliberately makes no assumption.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '日期差' : 'Date difference'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '开始日期' : 'Start' }}</span>
          <input v-model="start" class="tb-input" type="date" />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '结束日期' : 'End' }}</span>
          <input v-model="end" class="tb-input" type="date" />
        </label>
      </div>

      <p v-if="error" class="tb-error">{{ error }}</p>

      <dl v-else-if="diff" class="facts">
        <div class="facts__row"><dt>{{ locale === 'zh' ? '天数' : 'Days' }}</dt><dd>{{ diff.days }}</dd></div>
        <div class="facts__row"><dt>{{ locale === 'zh' ? '周数' : 'Weeks' }}</dt><dd>{{ diff.weeks }}</dd></div>
        <div class="facts__row"><dt>{{ locale === 'zh' ? '月数' : 'Months' }}</dt><dd>{{ diff.months }}</dd></div>
        <div class="facts__row"><dt>{{ locale === 'zh' ? '年数' : 'Years' }}</dt><dd>{{ diff.years }}</dd></div>
        <div class="facts__row"><dt>{{ locale === 'zh' ? '工作日' : 'Working days' }}</dt><dd>{{ diff.workingDays }}</dd></div>
        <div class="facts__row"><dt>{{ locale === 'zh' ? '闰年' : 'Leap year' }}</dt><dd>{{ leap ? (locale === 'zh' ? '是' : 'Yes') : (locale === 'zh' ? '否' : 'No') }}</dd></div>
      </dl>
    </TerminalPanel>

    <TerminalPanel :title="locale === 'zh' ? '日期加减' : 'Date shift'" class="panel">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="amount" class="tb-input" type="number" />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '单位' : 'Unit' }}</span>
          <select v-model="unit" class="tb-select">
            <option value="day">{{ locale === 'zh' ? '天' : 'Days' }}</option>
            <option value="week">{{ locale === 'zh' ? '周' : 'Weeks' }}</option>
            <option value="month">{{ locale === 'zh' ? '月' : 'Months' }}</option>
            <option value="year">{{ locale === 'zh' ? '年' : 'Years' }}</option>
          </select>
        </label>
      </div>
      <p v-if="shifted" class="result">
        {{ start }} {{ amount >= 0 ? '+' : '' }}{{ amount }} {{ unit }} =
        <strong>{{ shifted.toISOString().slice(0, 10) }}</strong>
      </p>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.field {
  display: block;
  min-width: 160px;
  flex: 1;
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
  color: var(--tb-accent);
}

.panel {
  margin-top: 14px;
}

.result {
  margin: 13px 0 0;
  font-family: var(--tb-font-mono);
  font-size: 13px;
  color: var(--tb-text-dim);
}

.result strong {
  color: var(--tb-accent);
}
</style>