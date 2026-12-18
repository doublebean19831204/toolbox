<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { maskText } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const phone = ref(true)
const email = ref(true)
const idCard = ref(true)
const maskChar = ref('*')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

function run() {
  tool.value?.setOutput(
    maskText(input.value, { phone: phone.value, email: email.value, idCard: idCard.value, maskChar: maskChar.value }),
  )
}

const help = {
  usage: {
    zh: '按大陆手机号（11 位）、邮箱、身份证号（18 位）规则批量脱敏，保留首尾便于识别。自定义掩码字符可用于区分数据来源。',
    en: 'Masks mainland China mobile numbers (11 digits), emails and 18-digit IDs while keeping the head and tail readable. A custom mask character helps distinguish sources.',
  },
  faq: [
    {
      question: { zh: '脱敏后可以还原吗？', en: 'Can masked text be restored?' },
      answer: {
        zh: '不能。脱敏是单向替换，请保留原始数据备份。识别基于正则，可能漏掉非标准格式。',
        en: 'No. Masking is a one-way substitution, so keep the original. Matching is regex-based and may miss non-standard formats.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool ref="tool" v-model="input" input-label="Text" output-label="Masked" placeholder="手机：13812345678&#10;邮箱：alice@example.com" :live="false">
      <template #input-actions>
        <label class="tb-checkbox"><input v-model="phone" type="checkbox" />{{ locale === 'zh' ? '手机号' : 'Phone' }}</label>
        <label class="tb-checkbox"><input v-model="email" type="checkbox" />Email</label>
        <label class="tb-checkbox"><input v-model="idCard" type="checkbox" />{{ locale === 'zh' ? '身份证' : 'ID card' }}</label>
        <label class="mask">
          {{ locale === 'zh' ? '掩码字符' : 'Mask char' }}
          <input v-model="maskChar" class="tb-input mask__input" maxlength="3" />
        </label>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="run">{{ t('common.run') }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.mask {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.mask__input {
  width: 52px;
  padding: 4px 8px;
  text-align: center;
}
</style>