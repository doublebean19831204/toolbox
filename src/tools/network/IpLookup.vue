<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { IP_PROVIDER, lookupIp, type IpInfo } from '@/services/network'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const ip = ref('')
const info = ref<IpInfo | null>(null)
const error = ref('')
const busy = ref(false)

async function run() {
  busy.value = true
  error.value = ''
  info.value = null
  const result = await lookupIp(ip.value)
  if (result.ok && result.data) info.value = result.data
  else error.value = result.error ?? 'Lookup failed'
  busy.value = false
}

const rows = () =>
  info.value
    ? [
        { label: 'IP', value: info.value.ip },
        { label: props.locale === 'zh' ? '国家/地区' : 'Country', value: [info.value.country, info.value.countryCode].filter(Boolean).join(' · ') },
        { label: props.locale === 'zh' ? '城市' : 'City', value: [info.value.region, info.value.city].filter(Boolean).join(', ') },
        { label: props.locale === 'zh' ? '运营商' : 'ISP', value: info.value.org ?? '—' },
        { label: 'ASN', value: info.value.asn ?? '—' },
        { label: props.locale === 'zh' ? '时区' : 'Timezone', value: info.value.timezone ?? '—' },
        {
          label: props.locale === 'zh' ? '坐标' : 'Coordinates',
          value: info.value.latitude !== undefined ? `${info.value.latitude}, ${info.value.longitude}` : '—',
        },
      ].filter((row) => row.value !== '')
          : []

const help = {
  usage: {
    zh: '留空即查询当前公网 IP，也可以输入指定 IP。查询通过 ipwho.is 完成，你的 IP 会发送给该服务。',
    en: 'Leave empty to look up your public IP, or enter a specific address. The query goes through ipwho.is, so your IP is sent to that provider.',
  },
  faq: [
    {
      question: { zh: '为什么显示的位置不精确？', en: 'Why is the location imprecise?' },
      answer: {
        zh: 'IP 归属地基于运营商注册地址，通常只能定位到城市级，VPN 或代理会进一步影响结果。',
        en: 'IP geolocation is based on registrar data and is usually city-level at best; VPNs and proxies skew it further.',
      },
    },
    {
      question: { zh: '支持 IPv6 吗？', en: 'Is IPv6 supported?' },
      answer: {
        zh: '支持，取决于你的网络与接口提供商是否具备 IPv6 数据。',
        en: 'Yes, as long as your network and the provider have IPv6 data.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="locale === 'zh' ? 'IP 查询' : 'IP lookup'">
      <div class="row">
        <input v-model="ip" class="tb-input" :placeholder="locale === 'zh' ? '留空查询本机公网 IP' : 'Leave empty for your public IP'" spellcheck="false" />
        <button type="button" class="tb-btn tb-btn--primary" :disabled="busy" @click="run">
          {{ busy ? t('common.loading') : t('common.run') }}
        </button>
      </div>
      <p class="provider">{{ locale === 'zh' ? '数据来源' : 'Provider' }}: {{ IP_PROVIDER }}</p>
    </TerminalPanel>

    <p v-if="error" class="tb-error err">{{ error }}</p>

    <TerminalPanel v-if="info" :title="locale === 'zh' ? '查询结果' : 'Result'" class="panel">
      <template #actions>
        <CopyButton :text="rows().map((row) => `${row.label}: ${row.value}`).join('\n')" small />
      </template>
      <dl class="facts">
        <div v-for="row in rows()" :key="row.label" class="facts__row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  gap: 9px;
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
}
</style>