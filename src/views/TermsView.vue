<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { useLocale } from '@/composables/useLocale'

const { t } = useI18n()
const { locale } = useLocale()

useSeoHead({
  title: `${t('footer.terms')} — ToolBox`,
  description: t('footer.terms'),
  locale: locale.value,
  path: 'terms',
})
</script>

<template>
  <div class="tb-container tb-page prose-wrap tb-prose">
    <h1>{{ t('footer.terms') }}</h1>

    <template v-if="locale === 'zh'">
      <h2>1. 服务说明</h2>
      <p>ToolBox 提供免费的浏览器在线工具，无需注册即可使用。服务按「现状」提供，不承诺结果适用于任何特定用途。</p>

      <h2>2. 使用限制</h2>
      <ul>
        <li>不得使用本服务处理违法内容。</li>
        <li>不得对本站发起自动化攻击、压力测试或恶意抓取。</li>
        <li>不得利用网络工具探测未授权的第三方系统。</li>
      </ul>

      <h2>3. 责任范围</h2>
      <p>
        工具结果可能因输入数据、浏览器实现或第三方接口状态而出现偏差。请在执行破坏性操作（如替换生产文件）前自行验证结果。
      </p>

      <h2>4. 变更</h2>
      <p>我们可能调整工具集合与条款内容，重大变更会在站点公告中说明。</p>
    </template>

    <template v-else>
      <h2>1. Service</h2>
      <p>
        ToolBox provides free browser-based tools with no registration. The service is provided "as is" without
        warranty of fitness for any particular purpose.
      </p>

      <h2>2. Acceptable use</h2>
      <ul>
        <li>Do not use the service for unlawful content.</li>
        <li>Do not run automated attacks, load tests or abusive scraping against this site.</li>
        <li>Do not use the network tools to probe third-party systems without authorization.</li>
      </ul>

      <h2>3. Liability</h2>
      <p>
        Results may vary with input data, browser behaviour or third-party API status. Verify output yourself
        before performing destructive operations such as overwriting production files.
      </p>

      <h2>4. Changes</h2>
      <p>We may adjust the tool set and these terms; significant changes will be announced on the site.</p>
    </template>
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