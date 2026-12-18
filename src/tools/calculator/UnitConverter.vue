<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { UNITS, convertUnit, type UnitCategory } from '@/core/calc'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const category = ref<UnitCategory>('length')
const value = ref(1)
const from = ref('m')
const to = ref('km')
const error = ref('')

const categories: UnitCategory[] = ['length', 'weight', 'temperature', 'area', 'volume', 'speed']

const categoryLabels: Record<UnitCategory, { zh: string; en: string }> = {
  length: { zh: '长度', en: 'Length' },
  weight: { zh: '重量', en: 'Weight' },
  temperature: { zh: '温度', en: 'Temperature' },
  area: { zh: '面积', en: 'Area' },
  volume: { zh: '体积', en: 'Volume' },
  speed: { zh: '速度', en: 'Speed' },
}

const units = computed(() => Object.entries(UNITS[category.value]))

const result = computed(() => {
  error.value = ''
  try {
    return convertUnit(category.value, from.value, to.value, value.value)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
    return null
  }
})

function onCategoryChange() {
  const keys = Object.keys(UNITS[category.value])
  from.value = keys[0]
  to.value = keys[1] ?? keys[0]
}

function swap() {
  ;[from.value, to.value] = [to.value, from.value]
}

const format = (input: number) => {
  if (!Number.isFinite(input)) return '—'
  if (input !== 0 && (Math.abs(input) < 0.001 || Math.abs(input) >= 1e9)) return input.toExponential(4)
  return String(Number(input.toPrecision(10)))
}

const help = {
  usage: {
    zh: '选择分类与单位后实时换算。温度使用真实换算公式，其余分类按国际标准比例换算。',
    en: 'Pick a category and units for live conversion. Temperature uses real conversion formulas; other categories use standard ratios.',
  },
  faq: [
    {
      question: { zh: '为什么结果有浮点误差？', en: 'Why is there a floating-point error?' },
      answer: {
        zh: '英制与公制之间是非整数比例（如 1 inch = 0.0254 m），二进制浮点无法精确表示，结果按 10 位有效数字显示。',
        en: 'Imperial-to-metric ratios are non-terminating (1 inch = 0.0254 m), which binary floats cannot represent exactly. Results show 10 significant digits.',
      },
    },
  ],
}
</script>

<template>
  <TerminalPanel :title="locale === 'zh' ? '单位换算' : 'Unit converter'">
    <div class="cats">
      <button
        v-for="item in categories"
        :key="item"
        type="button"
        class="tb-btn tb-btn--sm"
        :class="{ 'tb-btn--primary': category === item }"
        @click="category = item; onCategoryChange()"
      >
        {{ categoryLabels[item][locale] }}
      </button>
    </div>

    <div class="row">
      <label class="field">
        <span class="tb-label">{{ t('common.count') }}</span>
        <input v-model.number="value" class="tb-input" type="number" step="any" />
      </label>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '从' : 'From' }}</span>
        <select v-model="from" class="tb-select">
          <option v-for="[key, unit] in units" :key="key" :value="key">{{ unit.label }}</option>
        </select>
      </label>
      <button type="button" class="tb-btn swap" :aria-label="t('common.swap')" @click="swap">⇄</button>
      <label class="field">
        <span class="tb-label">{{ locale === 'zh' ? '到' : 'To' }}</span>
        <select v-model="to" class="tb-select">
          <option v-for="[key, unit] in units" :key="key" :value="key">{{ unit.label }}</option>
        </select>
      </label>
    </div>

    <p v-if="error" class="tb-error">{{ error }}</p>
    <p v-else class="result">
      {{ format(value) }} {{ from }} = <strong>{{ result === null ? '—' : format(result) }}</strong> {{ to }}
    </p>
  </TerminalPanel>

  <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
</template>

<style scoped>
.cats {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 15px;
}

.row {
  display: flex;
  align-items: end;
  gap: 11px;
  flex-wrap: wrap;
}

.field {
  display: block;
  flex: 1 1 150px;
  min-width: 130px;
}

.swap {
  padding: 9px 12px;
}

.result {
  margin: 16px 0 0;
  font-family: var(--tb-font-mono);
  font-size: 16px;
  color: var(--tb-text-dim);
}

.result strong {
  color: var(--tb-accent);
}
</style>