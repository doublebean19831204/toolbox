<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { randomNumbers } from '@/core/random'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const min = ref(1)
const max = ref(100)
const count = ref(5)
const unique = ref(true)
const values = ref<number[]>([])
const error = ref('')

function generate() {
  error.value = ''
  try {
    values.value = randomNumbers(count.value, min.value, max.value, !unique.value)
  } catch (caught) {
    values.value = []
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

generate()

const help = {
  usage: {
    zh: '在闭区间内生成加密安全随机整数。勾选「不重复」时会做去重采样，因此数量不能超过区间大小。',
    en: 'Generates cryptographically secure integers in an inclusive range. With unique enabled it samples without replacement, so the count cannot exceed the range size.',
  },
  faq: [
    {
      question: { zh: '可以当抽奖用吗？', en: 'Is it fair enough for a lottery?' },
      answer: {
        zh: '使用 crypto.getRandomValues 与拒绝采样，是均匀分布。但结果对所有人可见且可重复抽样，适合朋友间抽签，不适合高价值公证场景。',
        en: 'crypto.getRandomValues with rejection sampling is uniform. Results are public and re-drawable, so it suits casual draws rather than high-stakes auditing.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '参数' : 'Parameters'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '最小值' : 'Min' }}</span>
          <input v-model.number="min" class="tb-input" type="number" />
        </label>
        <label class="field">
          <span class="tb-label">{{ locale === 'zh' ? '最大值' : 'Max' }}</span>
          <input v-model.number="max" class="tb-input" type="number" />
        </label>
        <label class="field">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="count" class="tb-input" type="number" min="1" max="1000" />
        </label>
        <label class="tb-checkbox unique"><input v-model="unique" type="checkbox" />{{ locale === 'zh' ? '不重复' : 'Unique' }}</label>
        <button type="button" class="tb-btn tb-btn--primary" @click="generate">{{ locale === 'zh' ? '生成' : 'Generate' }}</button>
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="values.length" :title="locale === 'zh' ? '结果' : 'Result'" class="panel">
      <template #actions>
        <CopyButton :text="values.join(', ')" small />
      </template>
      <div class="values">
        <span v-for="(value, index) in values" :key="index" class="values__item">{{ value }}</span>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: end;
  gap: 11px;
  flex-wrap: wrap;
}

.field {
  flex: 0 1 110px;
}

.unique {
  padding-bottom: 9px;
}

.err {
  margin-top: 10px;
}

.panel {
  margin-top: 14px;
}

.values {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.values__item {
  padding: 5px 10px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
  font-family: var(--tb-font-mono);
  font-size: 13px;
  color: var(--tb-accent);
}
</style>