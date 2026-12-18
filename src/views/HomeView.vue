<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowRight, Sparkles, ShieldCheck, Zap } from '@lucide/vue'
import { availableTools, categories, countByStatus, tools } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import { useSeoHead } from '@/composables/useSeoHead'
import { useRecentStore } from '@/stores/recent'
import ToolGrid from '@/components/ToolGrid.vue'
import ToolIcon from '@/components/ToolIcon.vue'

const { t } = useI18n()
const { locale, localePath } = useLocale()
const recent = useRecentStore()

const counts = computed(() => countByStatus())

const featured = computed(() =>
  ['json-formatter', 'base64', 'image-compressor', 'password-generator', 'timestamp-converter', 'text-diff']
    .map((slug) => availableTools.find((tool) => tool.slug === slug))
    .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool)),
)

const recentTools = computed(() =>
  recent.entries
    .map((entry) => tools.find((tool) => tool.id === entry.id))
    .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool))
    .slice(0, 4),
)

useSeoHead({
  title:
    locale.value === 'zh' ? 'ToolBox — 赛博终端式在线工具集' : 'ToolBox — Cyberpunk online tools',
  description:
    locale.value === 'zh'
      ? '60 款本地运行的在线工具：JSON 格式化、Base64、图片压缩、PDF 处理与加密计算，无需注册，数据不上传。'
      : '60 browser-local tools: JSON formatting, Base64, image compression, PDF processing and crypto — no sign-up, no uploads.',
  locale: locale.value,
  path: '',
})
</script>

<template>
  <div class="tb-container tb-page">
    <section class="hero">
      <p class="hero__eyebrow">
        <Sparkles :size="13" />
        {{ t('brand.tagline') }}
      </p>
      <h1 class="hero__title">{{ t('home.heroTitle') }}</h1>
      <p class="hero__sub">{{ t('home.heroSubtitle') }}</p>

      <div class="hero__actions">
        <RouterLink :to="localePath('tools')" class="tb-btn tb-btn--primary hero__cta">
          {{ t('home.cta') }}
          <ArrowRight :size="15" />
        </RouterLink>
        <div class="hero__stats">
          <span><strong>{{ counts.available }}</strong> {{ locale === 'zh' ? '已上线' : 'available' }}</span>
                  <span><strong>{{ counts.planned }}</strong> {{ locale === 'zh' ? '规划中' : 'planned' }}</span>
        </div>
      </div>
    </section>

    <section class="pillars">
      <article class="pillar">
        <ShieldCheck :size="17" />
        <div>
          <h2>{{ t('home.privacyTitle') }}</h2>
          <p>{{ t('home.privacyBody') }}</p>
        </div>
      </article>
      <article class="pillar">
        <Zap :size="17" />
        <div>
          <h2>{{ locale === 'zh' ? '按需加载' : 'Loaded on demand' }}</h2>
          <p>
            {{
              locale === 'zh'
                ? '每款工具独立拆包，只加载你正在使用的那一个。'
                : 'Every tool is its own chunk, so only the one you open is downloaded.'
            }}
          </p>
        </div>
      </article>
    </section>

    <section v-if="recentTools.length" class="block">
      <header class="block__head">
        <h2>{{ t('home.recent') }}</h2>
        <RouterLink :to="localePath('recent')" class="block__more">{{ t('nav.recent') }} →</RouterLink>
      </header>
      <ToolGrid :tools="recentTools" />
    </section>

    <section class="block">
      <header class="block__head">
        <h2>{{ t('home.categories') }}</h2>
      </header>
      <div class="cats">
        <RouterLink
          v-for="category in categories"
          :key="category.id"
          :to="localePath(`tools/${category.id}`)"
          class="cat"
        >
          <span class="cat__code">{{ category.code }}</span>
          <span class="cat__name">{{ category.name[locale] }}</span>
          <span class="cat__count">
            {{ tools.filter((tool) => tool.category === category.id).length }}
          </span>
        </RouterLink>
      </div>
    </section>

    <section class="block">
      <header class="block__head">
        <h2>{{ t('home.popular') }}</h2>
        <RouterLink :to="localePath('tools')" class="block__more">{{ t('nav.tools') }} →</RouterLink>
      </header>
      <ToolGrid :tools="featured" />
    </section>

    <section class="block">
      <header class="block__head">
        <h2>{{ t('nav.tools') }}</h2>
      </header>
      <ul class="index">
        <li v-for="tool in availableTools" :key="tool.id">
          <RouterLink :to="localePath(`tools/${tool.slug}`)">
            <ToolIcon :name="tool.icon" :size="14" />
            <span>{{ tool.name[locale] }}</span>
            <em>{{ tool.name[locale === 'zh' ? 'en' : 'zh'] }}</em>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding: 26px 0 34px;
  border-bottom: 1px solid var(--tb-border);
}

.hero__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--tb-accent);
}

.hero__title {
  margin: 0 0 12px;
  font-family: var(--tb-font-mono);
  font-size: clamp(26px, 4.2vw, 40px);
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--tb-text);
}

.hero__sub {
  max-width: 640px;
  margin: 0 0 22px;
  font-size: 14.5px;
  color: var(--tb-text-dim);
}

.hero__actions {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
}

.hero__cta {
  padding: 10px 18px;
  font-size: 13px;
}

.hero__stats {
  display: flex;
  gap: 18px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-text-dim);
}

.hero__stats strong {
  color: var(--tb-cyan);
  font-size: 15px;
}

.pillars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
  padding: 22px 0;
}

.pillar {
  display: flex;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius-lg);
  background: var(--tb-surface);
  color: var(--tb-accent);
}

.pillar h2 {
  margin: 0 0 4px;
  font-size: 13.5px;
  color: var(--tb-text);
}

.pillar p {
  margin: 0;
  font-size: 12.5px;
  color: var(--tb-text-dim);
}

.block {
  margin-top: 34px;
}

.block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 14px;
}

.block__head h2 {
  margin: 0;
  font-family: var(--tb-font-mono);
  font-size: 14px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--tb-text);
}

.block__more {
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-cyan);
}

.cats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
}

.cat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-surface);
  color: var(--tb-text);
}

.cat:hover {
  border-color: var(--tb-cyan);
  text-decoration: none;
}

.cat__code {
  font-family: var(--tb-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--tb-cyan);
}

.cat__name {
  font-size: 13px;
}

.cat__count {
  margin-left: auto;
  font-family: var(--tb-font-mono);
  font-size: 11px;
  color: var(--tb-text-dim);
}

.index {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 2px 16px;
}

.index a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 0;
  font-size: 12.5px;
  color: var(--tb-text-dim);
}

.index a:hover {
  color: var(--tb-cyan);
  text-decoration: none;
}

.index em {
  margin-left: auto;
  font-style: normal;
  font-family: var(--tb-font-mono);
  font-size: 10.5px;
  opacity: 0.6;
}
</style>