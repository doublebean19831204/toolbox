<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowRight, ShieldCheck, Zap, Boxes } from '@lucide/vue'
import { availableTools, categories, countByStatus, tools } from '@/data/tools'
import { useLocale } from '@/composables/useLocale'
import { useSeoHead } from '@/composables/useSeoHead'
import { useRecentStore } from '@/stores/recent'
import ToolGrid from '@/components/ToolGrid.vue'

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

const categoryCounts = computed(() =>
  categories.map((category) => ({
    ...category,
    count: tools.filter((tool) => tool.category === category.id).length,
  })),
)

useSeoHead({
  title: locale.value === 'zh' ? 'ToolBox — 本地运行的在线工具集' : 'ToolBox — Tools that run in your browser',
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
    <!-- Hero: one focal point, oversized headline, single primary CTA. -->
    <section class="hero">
      <p class="tb-eyebrow">{{ t('brand.tagline') }}</p>
      <h1 class="hero__title">{{ t('home.heroTitle') }}</h1>
      <p class="hero__sub">{{ t('home.heroSubtitle') }}</p>

      <div class="hero__actions">
        <RouterLink :to="localePath('tools')" class="tb-btn tb-btn--primary hero__cta">
          {{ t('home.cta') }}
          <ArrowRight :size="15" />
        </RouterLink>

        <dl class="hero__stats">
          <div>
            <dt>{{ locale === 'zh' ? '已上线' : 'Available' }}</dt>
            <dd>{{ counts.available }}</dd>
          </div>
          <div>
            <dt>{{ locale === 'zh' ? '分类' : 'Categories' }}</dt>
            <dd>{{ categories.length }}</dd>
          </div>
          <div>
            <dt>{{ locale === 'zh' ? '规划中' : 'Planned' }}</dt>
            <dd>{{ counts.planned }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- Value props: quieter than the hero, separated by hairlines. -->
    <section class="pillars">
      <article class="pillar">
        <span class="pillar__icon"><ShieldCheck :size="16" /></span>
        <div>
          <h3>{{ t('home.privacyTitle') }}</h3>
          <p>{{ t('home.privacyBody') }}</p>
        </div>
      </article>
      <article class="pillar">
        <span class="pillar__icon"><Zap :size="16" /></span>
        <div>
          <h3>{{ locale === 'zh' ? '按需加载' : 'Loaded on demand' }}</h3>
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

    <section v-if="recentTools.length" class="tb-section">
      <header class="tb-section-head">
        <h2>{{ t('home.recent') }}</h2>
        <RouterLink :to="localePath('recent')">{{ t('nav.recent') }} →</RouterLink>
      </header>
      <ToolGrid :tools="recentTools" />
    </section>

    <!-- Categories as a dense index, not cards competing with tool cards. -->
    <section class="tb-section">
      <header class="tb-section-head">
        <h2>{{ t('home.categories') }}</h2>
        <RouterLink :to="localePath('tools')">{{ t('nav.tools') }} →</RouterLink>
      </header>
      <div class="cats">
        <RouterLink
          v-for="category in categoryCounts"
          :key="category.id"
          :to="localePath(`tools/${category.id}`)"
          class="cat"
        >
          <span class="cat__code">{{ category.code }}</span>
          <span class="cat__name">{{ category.name[locale] }}</span>
          <span class="cat__count">{{ category.count }}</span>
        </RouterLink>
      </div>
    </section>

    <section class="tb-section">
      <header class="tb-section-head">
        <h2>{{ t('home.popular') }}</h2>
        <RouterLink :to="localePath('tools')">{{ t('nav.tools') }} →</RouterLink>
      </header>
      <ToolGrid :tools="featured" />
    </section>

    <!-- Full index: plain two-column list, no card inflation. -->
    <section class="tb-section">
      <header class="tb-section-head">
        <h2>
          <Boxes :size="16" class="inline-icon" />
          {{ locale === 'zh' ? '全部工具' : 'All tools' }}
        </h2>
        <span class="index-count">{{ availableTools.length }}</span>
      </header>
      <ul class="index">
        <li v-for="tool in availableTools" :key="tool.id">
          <RouterLink :to="localePath(`tools/${tool.slug}`)">
            <span class="index__name">{{ tool.name[locale] }}</span>
            <span class="index__alt">{{ tool.name[locale === 'zh' ? 'en' : 'zh'] }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* ============ Hero ============ */
.hero {
  padding-block: 56px 48px;
  border-bottom: 1px solid var(--tb-border);
}

.hero__title {
  max-width: 18em;
  margin: 14px 0 14px;
  /* The single largest type on the site — this is the hierarchy anchor. */
  font-size: clamp(32px, 5vw, var(--tb-text-3xl));
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.035em;
}

.hero__sub {
  max-width: 46em;
  color: var(--tb-text-2);
  font-size: var(--tb-text-lg);
  line-height: 1.55;
}

.hero__actions {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-top: 32px;
  flex-wrap: wrap;
}

.hero__cta {
  padding: 11px 20px;
  font-size: var(--tb-text-base);
}

.hero__stats {
  display: flex;
  gap: 28px;
  margin: 0;
}

.hero__stats > div {
  display: flex;
  flex-direction: column-reverse;
  gap: 1px;
}

.hero__stats dt {
  font-size: var(--tb-text-xs);
  color: var(--tb-text-dim);
}

.hero__stats dd {
  margin: 0;
  color: var(--tb-text);
  font-size: var(--tb-text-xl);
  font-weight: 640;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

/* ============ Pillars ============ */
.pillars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1px;
  margin-top: 1px;
  background: var(--tb-border);
  border-bottom: 1px solid var(--tb-border);
}

.pillar {
  display: flex;
  gap: 14px;
  padding: 24px 24px 24px 0;
  background: var(--tb-bg);
}

.pillar:last-child {
  padding-right: 0;
}

.pillar__icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border-radius: var(--tb-radius);
  background: var(--tb-accent-soft);
  color: var(--tb-accent-strong);
}

.pillar h3 {
  margin-bottom: 5px;
  font-size: var(--tb-text-base);
  font-weight: 600;
}

.pillar p {
  max-width: 40em;
  color: var(--tb-text-2);
  font-size: var(--tb-text-sm);
  line-height: 1.6;
}

/* ============ Categories ============ */
.cats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(212px, 1fr));
  gap: 8px;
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
  font-size: var(--tb-text-sm);
  transition:
    border-color 0.14s ease,
    background-color 0.14s ease;
}

.cat:hover {
  border-color: var(--tb-border-strong);
  background: var(--tb-surface-2);
  text-decoration: none;
}

.cat__code {
  font-family: var(--tb-font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--tb-accent-strong);
}

.cat__name {
  font-weight: 500;
}

.cat__count {
  margin-left: auto;
  color: var(--tb-text-dim);
  font-size: var(--tb-text-xs);
  font-variant-numeric: tabular-nums;
}

/* ============ Full index ============ */
.inline-icon {
  display: inline-block;
  margin-right: 7px;
  vertical-align: -2px;
  color: var(--tb-text-dim);
}

.index-count {
  color: var(--tb-text-dim);
  font-size: var(--tb-text-sm);
  font-variant-numeric: tabular-nums;
}

.index {
  list-style: none;
  margin: 0;
  padding: 0;
  columns: 2;
  column-gap: 40px;
}

.index li {
  break-inside: avoid;
}

.index a {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tb-border);
  color: var(--tb-text-2);
  font-size: var(--tb-text-sm);
}

.index a:hover {
  color: var(--tb-text);
  text-decoration: none;
}

.index a:hover .index__name {
  color: var(--tb-accent-strong);
}

.index__name {
  transition: color 0.14s ease;
}

.index__alt {
  margin-left: auto;
  color: var(--tb-text-dim);
  font-size: 11px;
  white-space: nowrap;
}

@media (max-width: 860px) {
  .hero {
    padding-block: 40px 36px;
  }

  .hero__actions {
    gap: 24px;
  }

  .pillars {
    grid-template-columns: 1fr;
  }

  .pillar {
    padding: 20px 0;
  }

  .index {
    columns: 1;
  }
}

@media (max-width: 560px) {
  .hero__stats {
    gap: 20px;
  }

  .index__alt {
    display: none;
  }
}
</style>