<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const value = ref(1)
const unit = ref('GB')
const base = ref<1000 | 1024>(1024)

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']

const rows = computed(() => {
  const index = UNITS.indexOf(unit.value)
  if (index === -1) return []
  const bytes = value.value * base.value ** index
  return UNITS.map((target) => ({
    unit: target,
    value: bytes / base.value ** UNITS.indexOf(target),
    bytes,
  }))
})

const format = (input: number) => {
  if (!Number.isFinite(input)) return '—'
  if (input !== 0 && Math.abs(input) < 0.0001) return input.toExponential(3)
  return String(Number(input.toPrecision(10)))
}

const help = {
  usage: {
    zh: '选择十进制（1000）或二进制（1024）标准后输入数值，即可得到从 B 到 PB 的全部换算结果。操作系统显示的「GB」通常按 1024 计算，而硬盘厂商按 1000 计算。',
    en: 'Choose decimal (1000) or binary (1024) and enter a value to see B through PB. Operating systems usually report GB using 1024, while drive vendors use 1000.',
  },
  faq: [
    {
      question: { zh: '为什么硬盘容量比标称小？', en: 'Why is a drive smaller than advertised?' },
      answer: {
        zh: '厂商按 1 GB = 10^9 字节标称，系统按 1 GiB = 2^30 字节显示，因此 1 TB 硬盘在系统中约显示 931 GB。',
        en: 'Vendors sell 1 GB = 10^9 bytes while systems display 1 GiB = 2^30 bytes, so a 1 TB drive shows around 931 GB.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '文件大小换算' : 'File size converter'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="value" class="tb-input" type="number" step="any" />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '单位' : 'Unit' }}</span>
          <select v-model="unit" class="tb-select">
            <option v-for="item in UNITS" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '进制标准' : 'Base' }}</span>
          <select v-model.number="base" class="tb-select">
            <option :value="1024">1024 (KiB)</option>
            <option :value="1000">1000 (KB)</option>
          </select>
        </label>
      </div>
    </TerminalPanel>

    <TerminalPanel :title="locale === 'zh' ? '换算结果' : 'Converted'" class="panel">
      <div v-for="row in rows" :key="row.unit" class="out">
        <span class="out__unit">{{ row.unit }}</span>
        <code class="out__value">{{ format(row.value) }}</code>
        <span class="out__bytes">{{ row.bytes.toLocaleString() }} B</span>
      </div>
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
  flex: 1 1 140px;
}

.panel {
  margin-top: 14px;
}

.out {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
}

.out:last-child {
  border-bottom: 0;
}

.out__unit {
  flex: 0 0 40px;
  color: var(--tb-text-dim);
}

.out__value {
  flex: 1;
  color: var(--tb-accent);
}

.out__bytes {
  color: var(--tb-text-dim);
  font-size: 11px;
}
</style>