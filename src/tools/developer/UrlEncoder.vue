<script setup lang="ts">
import { computed, ref } from 'vue'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { encodeUrlComponent, decodeUrlComponent, parseQuery, stringifyQuery } from '@/core/encoding'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const input = ref('')
const error = ref('')
const mode = ref<'component' | 'full'>('component')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const queryPairs = computed(() => {
  const text = input.value.trim()
  if (!text.includes('=')) return []
  return parseQuery(text.includes('?') ? text.split('?')[1] ?? '' : text)
})

function encode() {
  error.value = ''
  try {
    tool.value?.setOutput(mode.value === 'full' ? encodeURI(input.value) : encodeUrlComponent(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

function decode() {
  error.value = ''
  try {
    tool.value?.setOutput(decodeUrlComponent(input.value.trim()))
  } catch {
    error.value = props.locale === 'zh' ? '输入包含非法的百分号编码，例如单独的 %' : 'Input contains an invalid percent-encoding, such as a lone %'
  }
}

function encodePairs() {
  error.value = ''
  tool.value?.setOutput(stringifyQuery(queryPairs.value))
}

const help = {
  usage: {
    zh: 'Component 模式会编码所有保留字符（最适合单个参数值）；Full 模式保留 : / ? # & = 等 URL 结构字符，适合整条链接。解码会把 + 还原为空格。',
    en: 'Component mode encodes all reserved characters (best for a single value); Full mode keeps : / ? # & = and is meant for whole URLs. Decoding turns + into a space.',
  },
  faq: [
    {
      question: { zh: '什么时候用 + 表示空格？', en: 'When does + mean a space?' },
      answer: {
        zh: '只有 application/x-www-form-urlencoded 表单场景。路径中的 + 就是加号，因此本工具只在解码时把 + 转成空格。',
        en: 'Only in application/x-www-form-urlencoded forms. In paths + is a literal plus, so + is only converted while decoding.',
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
      input-label="URL / Text"
      output-label="Encoded / Decoded"
      placeholder="https://example.com/搜索?q=中文"
      filename="url.txt"
      :error="error"
    >
      <template #input-actions>
        <select v-model="mode" class="tb-select mode">
          <option value="component">Component</option>
          <option value="full">Full URL</option>
        </select>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="encode">{{ locale === 'zh' ? '编码' : 'Encode' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="decode">{{ locale === 'zh' ? '解码' : 'Decode' }}</button>
        <button v-if="queryPairs.length" type="button" class="tb-btn tb-btn--sm" @click="encodePairs">
          {{ locale === 'zh' ? '整理参数' : 'Normalize params' }}
        </button>
      </template>
      <template #below>
        <div v-if="queryPairs.length" class="pairs">
          <div v-for="([key, value], index) in queryPairs" :key="index" class="pairs__row">
            <code>{{ key }}</code>
            <span>=</span>
            <code>{{ value }}</code>
          </div>
        </div>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.mode {
  width: auto;
  padding: 4px 8px;
  font-size: 11.5px;
}

.pairs {
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-bg-alt);
}

.pairs__row {
  display: flex;
  gap: 8px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
  padding: 2px 0;
}

.pairs__row code {
  color: var(--tb-cyan);
}
</style>