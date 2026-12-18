<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { DNS_PROVIDER, dnsTypeName, resolveDns, type DnsAnswer, type DnsRecordType } from '@/services/network'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const domain = ref('example.com')
const type = ref<DnsRecordType>('A')
const answers = ref<DnsAnswer[]>([])
const error = ref('')
const busy = ref(false)

const TYPES: DnsRecordType[] = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA']

async function run() {
  if (!domain.value.trim()) return
  busy.value = true
  error.value = ''
  answers.value = []
  const result = await resolveDns(domain.value.trim(), type.value)
  if (result.ok) answers.value = result.data ?? []
  else error.value = result.error ?? 'Query failed'
  busy.value = false
}

const help = {
  usage: {
    zh: '通过 Cloudflare DNS-over-HTTPS 查询记录，无需 API Key。域名会被发送给该服务，DNS 查询本身也是公开信息。',
    en: 'Records are resolved via Cloudflare DNS-over-HTTPS with no API key. The domain is sent to that provider; DNS queries are public information anyway.',
  },
  faq: [
    {
      question: { zh: '为什么没有结果但网站能打开？', en: 'Why no results when the site loads?' },
      answer: {
        zh: '记录类型选择不当或域名仅使用通配符。可切换类型或先查询 NS 确认权威解析。',
        en: 'The record type may not exist, or the zone uses wildcards. Try another type, or query NS first.',
      },
    },
    {
      question: { zh: 'TTL 是什么？', en: 'What is TTL?' },
      answer: {
        zh: 'TTL 是递归 DNS 允许缓存该记录的时间（秒）。值越小越灵活，但解析请求更多。',
        en: 'TTL is how long (in seconds) resolvers may cache the record. Lower values are more flexible but cause more lookups.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? 'DNS 查询' : 'DNS lookup'">
      <div class="row">
        <input v-model="domain" class="tb-input" placeholder="example.com" spellcheck="false" />
        <select v-model="type" class="tb-select kind">
          <option v-for="item in TYPES" :key="item" :value="item">{{ item }}</option>
        </select>
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
      <p class="provider">{{ locale === 'zh' ? '数据来源' : 'Provider' }}: {{ DNS_PROVIDER }}</p>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="answers.length" :title="`${type} · ${answers.length}`" class="panel">
      <table class="records">
        <thead>
          <tr>
            <th>{{ locale === 'zh' ? '类型' : 'Type' }}</th>
            <th>TTL</th>
            <th>{{ locale === 'zh' ? '值' : 'Value' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(answer, index) in answers" :key="index">
            <td>{{ dnsTypeName(answer.type) }}</td>
            <td>{{ answer.TTL }}</td>
            <td class="value">{{ answer.data }}</td>
          </tr>
        </tbody>
      </table>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 9px;
}

.kind {
  width: 110px;
  flex: 0 0 auto;
}

.provider {
  margin: 9px 0 0;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

.err,
.panel {
  margin-top: 14px;
}

.records {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.records th,
.records td {
  padding: 6px 9px;
  border-bottom: 1px solid var(--tb-border);
  text-align: left;
}

.records th {
  color: var(--tb-text-dim);
  font-weight: 500;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.records .value {
  word-break: break-all;
  color: var(--tb-text);
}
</style>