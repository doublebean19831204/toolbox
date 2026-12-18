<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { convertPunctuation, type PunctuationDirection } from '@/core/text'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const direction = ref<PunctuationDirection>('zh2en')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(convertPunctuation(input.value, direction.value))
}

const modes: Array<{ value: PunctuationDirection; zh: string; en: string }> = [
  { value: 'zh2en', zh: '中文标点 → 英文', en: 'CJK → ASCII' },
  { value: 'en2zh', zh: '英文标点 → 中文', en: 'ASCII → CJK' },
  { value: 'half', zh: '全角 → 半角', en: 'Full-width → half-width' },
  { value: 'full', zh: '半角 → 全角', en: 'Half-width → full-width' },
]

const help = {
  usage: {
    zh: '中英标点转换会逐字符映射，不改变文字本身；全角半角转换遵循 Unicode 偏移规则，因此不仅限于标点，也会处理全角字母和数字。',
    en: 'CJK/ASCII conversion maps punctuation character by character without touching the letters. Full/half-width conversion follows the Unicode offset rule, so full-width letters and digits are converted too.',
  },
  faq: [
    {
      question: { zh: '为什么引号方向看起来不对？', en: 'Why do quote marks look wrong?' },
      answer: {
        zh: '英文双引号左右同形，映射到中文时统一使用左引号 “。需要严格成对时可手动调整。',
        en: 'ASCII quotes have no direction, so they map to the left CJK quote. Adjust manually if strict pairing matters.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Converted" placeholder="你好，世界。" :live="false">
      <template #input-actions>
        <select v-model="direction" class="tb-select sel">
          <option v-for="item in modes" :key="item.value" :value="item.value">{{ item[locale] }}</option>
        </select>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.sel {
  width: auto;
  padding: 4px 8px;
  font-size: 11.5px;
}
</style>