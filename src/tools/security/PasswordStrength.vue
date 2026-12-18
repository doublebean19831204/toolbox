<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { estimateStrength } from '@/core/crypto'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const password = ref('')
const show = ref(false)

const result = computed(() => estimateStrength(password.value))

const LABELS: Record<string, { zh: string; en: string }> = {
  'very-weak': { zh: '极弱', en: 'Very weak' },
  weak: { zh: '弱', en: 'Weak' },
  fair: { zh: '一般', en: 'Fair' },
  strong: { zh: '强', en: 'Strong' },
  'very-strong': { zh: '极强', en: 'Very strong' },
}

const color = computed(() => {
  if (result.value.score >= 60) return 'var(--tb-accent)'
  if (result.value.score >= 40) return 'var(--tb-cyan)'
  if (result.value.score >= 20) return 'var(--tb-warn)'
  return 'var(--tb-danger)'
})

const help = {
  usage: {
    zh: '输入密码后本地评估强度：按字符集估算熵值，并检测常见弱密码、重复字符与键盘序列。密码不会离开浏览器，也不会被记录。',
    en: 'Passwords are evaluated locally: entropy is estimated from the charset, and common passwords, repeated characters and keyboard patterns are flagged. Nothing leaves the browser.',
  },
  faq: [
    {
      question: { zh: '评分为「极强」就绝对安全吗？', en: 'Does "very strong" mean absolutely safe?' },
      answer: {
        zh: '不是。若密码已在数据泄露库中出现，再复杂也可能被撞库。请使用唯一密码并开启双因素认证。',
        en: 'No. If the password appeared in a breach, complexity will not save it. Use unique passwords and enable 2FA.',
      },
    },
    {
      question: { zh: '会检查泄露库吗？', en: 'Does it check breach databases?' },
      answer: {
        zh: '不会。那需要联网查询，本工具坚持离线评估。内置的常见密码表仅用于明显弱密码提示。',
        en: 'No. That needs a network query and this tool stays offline. The bundled common-password list only catches obvious cases.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '密码' : 'Password'">
      <div class="row">
        <input
          v-model="password"
          class="tb-input"
          :type="show ? 'text' : 'password'"
          autocomplete="off"
          spellcheck="false"
          :placeholder="t('common.input')"
        />
        <button type="button" class="tb-btn tb-btn--sm" @click="show = !show">
          {{ show ? (locale === 'zh' ? '隐藏' : 'Hide') : (locale === 'zh' ? '显示' : 'Show') }}
        </button>
      </div>

      <div class="meter">
        <div class="meter__track">
          <div class="meter__fill" :style="{ width: `${result.score}%`, background: color }" />
        </div>
        <div class="meter__meta">
          <span :style="{ color }">{{ LABELS[result.label][locale] }} · {{ result.score }}/100</span>
          <span class="dim">{{ result.entropy }} bit</span>
        </div>
      </div>

      <ul v-if="result.warnings.length" class="warnings">
        <li v-for="warning in result.warnings" :key="warning">{{ warning }}</li>
      </ul>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 9px;
}

.meter {
  margin-top: 14px;
}

.meter__track {
  height: 7px;
  border-radius: 999px;
  background: var(--tb-input);
  border: 1px solid var(--tb-border);
  overflow: hidden;
}

.meter__fill {
  height: 100%;
  transition: width 0.2s ease, background-color 0.2s ease;
}

.meter__meta {
  display: flex;
  justify-content: space-between;
  margin-top: 7px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
}

.dim {
  color: var(--tb-text-dim);
}

.warnings {
  margin: 13px 0 0;
  padding-left: 18px;
  color: var(--tb-warn);
  font-size: 12.5px;
}

.warnings li {
  margin: 3px 0;
}
</style>