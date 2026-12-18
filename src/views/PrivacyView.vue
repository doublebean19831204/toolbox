<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSeoHead } from '@/composables/useSeoHead'
import { useLocale } from '@/composables/useLocale'

const { t } = useI18n()
const { locale } = useLocale()

useSeoHead({
  title: `${t('footer.privacy')} — ToolBox`,
  description: t('footer.privacy'),
  locale: locale.value,
  path: 'privacy',
})
</script>

<template>
  <div class="tb-container tb-page prose-wrap tb-prose">
    <h1>{{ t('footer.privacy') }}</h1>

    <template v-if="locale === 'zh'">
      <h2>1. 我们处理哪些数据</h2>
      <p>
        你输入到工具中的文本、图片、PDF 和表格文件默认只在浏览器内存中处理，不会上传到服务器。只有明确标注「需要网络」的工具会把查询参数发送给对应的第三方服务。
      </p>

      <h2>2. 本地存储</h2>
      <p>
        我们使用浏览器 localStorage 保存三项内容：主题偏好、界面语言、收藏与最近使用记录。这些数据不会离开你的设备，可在设置页面一键清除。
      </p>

      <h2>3. 第三方接口</h2>
      <p>
        IP 查询、DNS 查询、HTTP 状态检查等网络工具会调用公共接口，查询内容（如域名或 URL）会发送给该服务商。对应工具页面会明确说明数据流向。
      </p>

      <h2>4. 统计与追踪</h2>
      <p>第一版不接入任何广告、用户画像或跨站追踪脚本。</p>

      <h2>5. 你的权利</h2>
      <p>由于我们不在服务器端保存用户数据，清除浏览器本站数据即可彻底删除全部本地记录。</p>
    </template>

    <template v-else>
      <h2>1. What we process</h2>
      <p>
        Text, images, PDFs and spreadsheets you enter are processed in browser memory by default and are never
        uploaded. Only tools explicitly marked as requiring the network send query parameters to a third party.
      </p>

      <h2>2. Local storage</h2>
      <p>
        We use browser localStorage for three things: theme preference, interface language, and favorites plus
        recent history. This data never leaves your device and can be cleared from the settings page.
      </p>

      <h2>3. Third-party APIs</h2>
      <p>
        Network tools such as IP lookup, DNS lookup and HTTP status checks call public endpoints, so the query
        (a domain or URL) is sent to that provider. Each tool page states this explicitly.
      </p>

      <h2>4. Analytics and tracking</h2>
      <p>The first release ships no advertising, profiling or cross-site tracking scripts.</p>

      <h2>5. Your rights</h2>
      <p>
        Because no user data is stored on a server, clearing this site's browser data removes every local record.
      </p>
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