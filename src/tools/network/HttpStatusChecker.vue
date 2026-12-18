<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { probeHttp, type HttpProbe } from '@/services/network'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const url = ref('https://example.com')
const probe = ref<HttpProbe | null>(null)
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
  probe.value = null
  try {
    probe.value = await probeHttp(target)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const help = {
  usage: {
    zh: '请求目标 URL 并显示状态码与耗时。受浏览器跨域（CORS）限制：若目标未开放 CORS，只能确认「可访问」而读不到状态码，此时工具会明确说明。',
    en: 'Requests the URL and reports status plus timing. Browser CORS limits apply: if the target does not allow cross-origin reads, only reachability can be confirmed and the tool says so explicitly.',
  },
  faq: [
    {
      question: { zh: '为什么状态码是空的？', en: 'Why is the status code empty?' },
      answer: {
        zh: 'CORS 阻止了读取响应。这不是请求失败，浏览器只是不允许 JavaScript 看到细节。',
        en: 'CORS blocked reading the response. The request itself succeeded; JavaScript simply cannot see the details.',
      },
    },
    {
      question: { zh: '能检查 POST 接口吗？', en: 'Can it test a POST endpoint?' },
      answer: {
        zh: '当前只发 GET 请求，避免误触发写操作。',
        en: 'Only GET is issued to avoid triggering writes.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="'HTTP'">
      <div class="row">
        <input v-model="url" class="tb-input" placeholder="https://example.com" spellcheck="false" />
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="probe" :title="locale === 'zh' ? '响应' : 'Response'" class="panel">
      <dl class="facts">
        <div class="facts__row">
          <dt>{{ locale === 'zh' ? '状态' : 'Status' }}</dt>
          <dd :class="probe.ok ? 'tb-ok' : 'bad'">
                  <template v-if="probe.failed">
                    {{ locale === 'zh' ? '请求失败' : 'Request failed' }}
                  </template>
                  <template v-else-if="probe.opaque">
                    {{ locale === 'zh' ? '不可见（CORS）' : 'Hidden (CORS)' }}
                  </template>
                  <template v-else>{{ probe.status }} {{ probe.statusText ?? '' }}</template>
          </dd>
        </div>
        <div class="facts__row">
          <dt>{{ locale === 'zh' ? '耗时' : 'Elapsed' }}</dt>
          <dd>{{ probe.elapsedMs }} ms</dd>
        </div>
        <div class="facts__row">
          <dt>{{ locale === 'zh' ? '最终地址' : 'Final URL' }}</dt>
          <dd class="break">{{ probe.url }}</dd>
        </div>
              <div v-if="probe.failed && probe.statusText" class="facts__row">
                <dt>{{ locale === 'zh' ? '原因' : 'Reason' }}</dt>
                <dd class="break">{{ probe.statusText }}</dd>
              </div>
      </dl>

      <p v-if="probe.opaque" class="note">
        {{
          locale === 'zh'
            ? '目标是可达的，但浏览器不允许跨域读取状态码。这不代表请求失败。'
            : 'The target is reachable, but the browser hides the status across origins. This does not mean the request failed.'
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
  flex: 0 0 110px;
  color: var(--tb-text-dim);
}

.facts dd {
  margin: 0;
  color: var(--tb-text);
}

.bad {
  color: var(--tb-danger);
}

.break {
  word-break: break-all;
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