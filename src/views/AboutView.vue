<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { useLocale } from '@/composables/useLocale'
import { countByStatus } from '@/data/tools'

const { t } = useI18n()
const { locale } = useLocale()
const counts = countByStatus()

useSeoHead({
  title: `${t('about.title')} — ToolBox`,
  description: t('about.intro'),
  locale: locale.value,
  path: 'about',
})
</script>

<template>
  <div class="tb-container tb-page prose-wrap tb-prose">
    <h1>{{ t('about.title') }}</h1>
    <p>{{ t('about.intro') }}</p>

    <h2>{{ locale === 'zh' ? '我们做什么' : 'What we build' }}</h2>
    <p>
      {{
        locale === 'zh'
          ? 'ToolBox 把开发者、设计师和普通用户每天都会用到的小工具集中在一个页面里。每款工具都有独立地址、独立说明和独立测试，而不是简单堆在一起的链接。'
          : 'ToolBox gathers the small utilities developers, designers and everyday users need into one place. Each tool has its own URL, its own documentation and its own tests — not just a pile of links.'
      }}
    </p>

    <h2>{{ locale === 'zh' ? '数据与隐私' : 'Data and privacy' }}</h2>
    <ul>
      <li>
        {{
          locale === 'zh'
            ? '除少数需要第三方接口的网络工具外，所有内容都在浏览器内处理。'
            : 'Apart from a few network tools that call third-party APIs, everything is processed in your browser.'
        }}
      </li>
      <li>
        {{
          locale === 'zh'
            ? '不需要账号，不收集个人信息，不接入广告追踪。'
            : 'No accounts, no personal data collection, no ad tracking.'
        }}
      </li>
      <li>
        {{
          locale === 'zh'
            ? '收藏与使用记录只保存在你自己的浏览器本地存储中，可随时清除。'
            : 'Favorites and history live only in your own browser storage and can be cleared at any time.'
        }}
      </li>
    </ul>

    <h2>{{ locale === 'zh' ? '当前状态' : 'Current status' }}</h2>
    <p>
      {{
        locale === 'zh'
          ? `已上线 ${counts.available} 款工具，另有 ${counts.planned} 款在开发中。规划中的工具会在列表中标明状态，不会伪装成可用功能。`
          : `${counts.available} tools are available and ${counts.planned} more are in development. Planned tools are labelled as such and never pretend to work.`
      }}
    </p>
  </div>
</template>

<style scoped>
.prose-wrap {
  max-width: 820px;
}

.prose-wrap h1 {
  font-family: var(--tb-font-mono);
  font-size: 24px;
}
</style>