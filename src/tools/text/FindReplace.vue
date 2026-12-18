<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { findReplace } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const find = ref('')
const replace = ref('')
const useRegex = ref(false)
const caseSensitive = ref(false)
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const occurrences = computed(() => {
  if (!find.value || !input.value) return 0
  try {
    if (useRegex.value) {
      const regex = new RegExp(find.value, caseSensitive.value ? 'g' : 'gi')
      return (input.value.match(regex) ?? []).length
    }
    const needle = caseSensitive.value ? find.value : find.value.toLowerCase()
    const haystack = caseSensitive.value ? input.value : input.value.toLowerCase()
    let count = 0
    let index = haystack.indexOf(needle)
    while (index !== -1) {
      count += 1
      index = haystack.indexOf(needle, index + needle.length)
    }
    return count
  } catch {
    return 0
  }
})

function run() {
  error.value = ''
  try {
    tool.value?.setOutput(findReplace(input.value, find.value, replace.value, { regex: useRegex.value, caseSensitive: caseSensitive.value }))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const help = {
  usage: {
    zh: '输入查找内容与替换内容后执行。正则模式下可用 $1、$<name> 引用捕获组。替换前会显示预计匹配次数（最多统计全部）。',
    en: 'Enter a search term and replacement, then run. In regex mode use $1 or $<name> for capture groups. The expected match count is shown before replacing.',
  },
  faq: [
    {
      question: { zh: '特殊字符需要转义吗？', en: 'Do I need to escape special characters?' },
      answer: {
        zh: '普通模式下不需要，工具会自动转义。正则模式下请自行书写合法正则。',
        en: 'Not in plain mode — escaping is automatic. In regex mode write a valid pattern yourself.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Result" placeholder="Replace me" :live="false" :error="error">
      <template #before-input>
        <div class="fields">
          <label>
            <span class="tb-label">{{ locale === 'zh' ? '查找' : 'Find' }}</span>
            <input v-model="find" class="tb-input" spellcheck="false" />
          </label>
          <label>
            <span class="tb-label">{{ locale === 'zh' ? '替换为' : 'Replace with' }}</span>
            <input v-model="replace" class="tb-input" spellcheck="false" />
          </label>
        </div>
      </template>
      <template #input-actions>
        <label class="tb-checkbox"><input v-model="useRegex" type="checkbox" />Regex</label>
        <label class="tb-checkbox"><input v-model="caseSensitive" type="checkbox" />{{ locale === 'zh' ? '区分大小写' : 'Case sensitive' }}</label>
        <span class="count">{{ occurrences }} {{ locale === 'zh' ? '处匹配' : 'matches' }}</span>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 10px;
}

.count {
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-cyan);
}

@media (max-width: 620px) {
  .fields {
    grid-template-columns: 1fr;
  }
}
</style>