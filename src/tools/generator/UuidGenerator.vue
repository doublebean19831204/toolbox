<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import CopyButton from '@/components/CopyButton.vue'
import { generateUuids } from '@/core/random'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const count = ref(5)
const uppercase = ref(false)
const uuids = ref<string[]>([])
const error = ref('')

function generate() {
  error.value = ''
  try {
    uuids.value = generateUuids(count.value).map((uuid) => (uppercase.value ? uuid.toUpperCase() : uuid))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

generate()

const allText = () => uuids.value.join('\n')

const help = {
  usage: {
    zh: '批量生成 UUID v4（随机 UUID），使用 crypto.getRandomValues 按 RFC 4122 设置版本与变体位。单次最多 1000 个。',
    en: 'Generates UUID v4 values using crypto.getRandomValues with the RFC 4122 version and variant bits set. Up to 1000 at a time.',
  },
  faq: [
    {
      question: { zh: 'UUID v4 会重复吗？', en: 'Can UUID v4 collide?' },
      answer: {
        zh: '122 位随机空间下碰撞概率极低（约 10^36 分之一），可放心用作标识符。',
        en: 'With 122 random bits the collision chance is negligible (about 1 in 10^36), so it is safe as an identifier.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TerminalPanel :title="'UUID v4'">
      <div class="row">
        <label class="field">
          <span class="tb-label">{{ t('common.count') }}</span>
          <input v-model.number="count" class="tb-input" type="number" min="1" max="1000" />
        </label>
        <label class="tb-checkbox upper"><input v-model="uppercase" type="checkbox" />{{ locale === 'zh' ? '大写' : 'Uppercase' }}</label>
        <button type="button" class="tb-btn tb-btn--primary" @click="generate">{{ locale === 'zh' ? '生成' : 'Generate' }}</button>
        <CopyButton :text="allText()" small />
      </div>
      <p v-if="error" class="tb-error err">{{ error }}</p>
    </TerminalPanel>

    <TerminalPanel v-if="uuids.length" :title="`${uuids.length} UUIDs`" class="panel">
      <div class="list">
        <div v-for="(uuid, index) in uuids" :key="index" class="list__row">
          <code>{{ uuid }}</code>
          <CopyButton :text="uuid" small />
        </div>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: end;
  gap: 12px;
  flex-wrap: wrap;
}

.field {
  flex: 0 0 110px;
}

.upper {
  padding-bottom: 9px;
}

.err {
  margin-top: 10px;
}

.panel {
  margin-top: 14px;
}

.list {
  max-height: 380px;
  overflow: auto;
}

.list__row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
  border-bottom: 1px solid var(--tb-border);
}

.list__row:last-child {
  border-bottom: 0;
}

.list__row code {
  flex: 1;
  font-family: var(--tb-font-mono);
  font-size: 12.5px;
  color: var(--tb-text);
}
</style>