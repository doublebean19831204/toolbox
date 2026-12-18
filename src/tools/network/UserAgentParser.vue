<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { parseUserAgent } from '@/core/userAgent'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const raw = ref('')
const custom = ref('')
const useCustom = ref(false)

onMounted(() => {
  raw.value = navigator.userAgent
})

const ua = computed(() => parseUserAgent(useCustom.value ? custom.value || raw.value : raw.value))

const rows = computed(() => [
  { label: props.locale === 'zh' ? '浏览器' : 'Browser', value: `${ua.value.browser} ${ua.value.browserVersion}`.trim() },
  { label: props.locale === 'zh' ? '渲染引擎' : 'Engine', value: ua.value.engine },
  { label: props.locale === 'zh' ? '操作系统' : 'OS', value: `${ua.value.os} ${ua.value.osVersion}`.trim() },
  { label: props.locale === 'zh' ? '设备类型' : 'Device', value: ua.value.device },
  ...(ua.value.headless
    ? [{ label: props.locale === 'zh' ? '无头模式' : 'Headless', value: props.locale === 'zh' ? '是（自动化环境）' : 'Yes (automation)' }]
    : []),
])

const help = {
  usage: {
    zh: '默认解析当前浏览器 UA。也可以粘贴其它 UA 字符串分析，例如排查兼容性问题时。解析基于特征匹配，不是完美识别。',
    en: 'Parses the current browser UA by default. You can paste another UA string too, for example when debugging compatibility. Matching is heuristic, not perfect.',
  },
  faq: [
    {
      question: { zh: 'UA 能用来判断设备吗？', en: 'Can UA determine the device?' },
      answer: {
        zh: '只能粗略判断。现代浏览器会冻结部分 UA 字段以保护隐私，可靠的适配应使用特性检测与响应式布局。',
        en: 'Only roughly. Modern browsers freeze parts of the UA for privacy, so feature detection and responsive layout are the reliable approach.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? 'User Agent' : 'User agent'">
      <template #actions>
        <CopyButton :text="raw" small />
        <label class="tb-checkbox"><input v-model="useCustom" type="checkbox" />{{ locale === 'zh' ? '手动输入' : 'Custom' }}</label>
      </template>
      <textarea
        v-if="useCustom"
        v-model="custom"
        class="tb-textarea"
        rows="4"
        spellcheck="false"
        :placeholder="raw"
      />
      <code v-else class="raw">{{ raw }}</code>
    </TerminalPanel>

    <TerminalPanel :title="locale === 'zh' ? '解析结果' : 'Parsed'" class="panel">
      <dl class="facts">
        <div v-for="row in rows" :key="row.label" class="facts__row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.raw {
  display: block;
  padding: 9px 11px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
  font-size: 12px;
  color: var(--tb-text-dim);
  word-break: break-all;
}

.panel {
  margin-top: 14px;
}

.facts {
  margin: 0;
}

.facts__row {
  display: flex;
  gap: 14px;
  padding: 7px 0;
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
  text-transform: capitalize;
}
</style>