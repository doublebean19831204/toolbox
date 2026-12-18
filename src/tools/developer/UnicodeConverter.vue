<script setup lang="ts">
import { ref } from 'vue'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { textToUnicode, unicodeToText, type UnicodeFormat } from '@/core/encoding'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const input = ref('')
const error = ref('')
const format = ref<UnicodeFormat>('js')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function encode() {
  error.value = ''
  tool.value?.setOutput(textToUnicode(input.value, format.value))
}

function decode() {
  error.value = ''
  tool.value?.setOutput(unicodeToText(input.value))
}

const help = {
  usage: {
    zh: '中文转 Unicode 支持 JavaScript（\\uXXXX）、HTML 实体（&#xXXXX;）、CSS（\\XXXX）和 Python 风格。反向转换会同时识别这几种写法。',
    en: 'Text-to-Unicode supports JavaScript (\\uXXXX), HTML entities (&#xXXXX;), CSS (\\XXXX) and Python style. The reverse direction recognizes all of them at once.',
  },
  faq: [
    {
      question: { zh: 'emoji 会被正确转换吗？', en: 'Are emoji handled correctly?' },
      answer: {
        zh: '会。工具按码点遍历字符串，因此 BMP 之外的字符（如 emoji）会输出成 4–5 位十六进制，不会出现代理项断裂。',
        en: 'Yes. Strings are iterated by code point, so non-BMP characters emit 4–5 hex digits instead of split surrogate pairs.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool
      ref="tool"
      v-model="input"
      input-label="Text / Unicode"
      output-label="Unicode / Text"
      placeholder="你好世界"
      filename="unicode.txt"
      :error="error"
    >
      <template #input-actions>
        <select v-model="format" class="tb-select fmt">
          <option value="js">JavaScript</option>
          <option value="html">HTML</option>
          <option value="css">CSS</option>
          <option value="python">Python</option>
        </select>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="encode">{{ locale === 'zh' ? '转为 Unicode' : 'To Unicode' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="decode">{{ locale === 'zh' ? '还原文本' : 'To text' }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.fmt {
  width: auto;
  padding: 4px 8px;
  font-size: 11.5px;
}
</style>