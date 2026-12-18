<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { traceRedirects, type RedirectHop } from '@/services/network'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const url = ref('http://example.com')
const hops = ref<RedirectHop[]>([])
const limited = ref(false)
const error = ref('')
const busy = ref(false)

function normalize(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

async function run() {
  const target = normalize(url.value)
  if (!target) return
  busy.value = true
  error.value = ''
  hops.value = []
  try {
    const result = await traceRedirects(target)
    hops.value = result.hops
    limited.value = result.limited
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '请求 URL 并显示起始地址与最终地址。浏览器不允许读取中间重定向链，因此工具会说明这一限制而不是编造跳转步骤。',
    en: 'Shows the starting URL and the final URL. Browsers do not expose intermediate hops, so the tool states that limitation instead of inventing steps.',
  },
  faq: [
    {
      question: { zh: '如何查看完整重定向链？', en: 'How can I see the full chain?' },
      answer: {
        zh: '需要用 curl -I -L 或服务端代理。浏览器安全模型从根本上禁止 JavaScript 读取中间响应。',
        en: 'Use curl -I -L or a server-side proxy. The browser security model prevents JavaScript from reading intermediate responses.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? '重定向查询' : 'Redirect checker'">
      <div class="row">
        <input v-model="url" class="tb-input" placeholder="http://example.com" spellcheck="false" />
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="hops.length" :title="`${hops.length} ${locale === 'zh' ? '个地址' : 'entries'}`" class="panel">
      <ol class="hops">
        <li v-for="(hop, index) in hops" :key="index" class="hops__item">
          <span class="hops__index">{{ index + 1 }}</span>
          <span class="hops__url">{{ hop.url }}</span>
          <span v-if="hop.status" class="tb-tag">{{ hop.status }}</span>
          <span v-if="hop.note" class="hops__note">{{ hop.note }}</span>
        </li>
      </ol>

      <p v-if="limited" class="note">
        {{
          locale === 'zh'
            ? '浏览器仅暴露最终地址与是否发生重定向，中间的 301/302 步骤无法读取。'
            : 'The browser only exposes the final URL and whether a redirect happened; intermediate 301/302 hops are not readable.'
        }}
      </p>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 9px;
}

.err,
.panel {
  margin-top: 14px;
}

.hops {
  list-style: none;
  margin: 0;
  padding: 0;
}

.hops__item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.hops__item:last-child {
  border-bottom: 0;
}

.hops__index {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  border-radius: 50%;
  border: 1px solid var(--tb-border-strong);
  color: var(--tb-text-dim);
  font-size: 10.5px;
}

.hops__url {
  flex: 1;
  color: var(--tb-text);
  word-break: break-all;
}

.hops__note {
  color: var(--tb-text-dim);
  font-size: 11px;
}

.note {
  margin: 12px 0 0;
  padding: 9px 11px;
  border: 1px solid rgba(251, 191, 36, 0.4);
  border-radius: var(--tb-radius);
  background: rgba(251, 191, 36, 0.07);
  font-size: 12.5px;
  color: var(--tb-warn);
}
</style>