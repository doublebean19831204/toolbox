<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TextTool from '@/tools/shared/TextTool.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatSql, minifySql } from '@/core/format'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const input = ref('')
const error = ref('')
const tool = ref<InstanceType<typeof TextTool> | null>(null)

const sample =
  'select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.created_at > now() - interval 30 day group by u.id, u.name order by orders desc limit 20'

function apply(fn: (value: string) => string) {
  error.value = ''
  if (!input.value.trim()) return tool.value?.setOutput('')
  try {
    tool.value?.setOutput(fn(input.value))
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  }
}

const help = {
  usage: {
    zh: '把单行 SQL 粘贴进来即可按 SELECT / FROM / WHERE / JOIN / GROUP BY 等关键字换行缩进。压缩模式会移除多余空白和括号内空格。',
    en: 'Paste a single-line query to break it across SELECT / FROM / WHERE / JOIN / GROUP BY. Minify removes redundant whitespace.',
  },
  faq: [
    {
      question: { zh: '会改写我的 SQL 语义吗？', en: 'Will it change my query semantics?' },
      answer: {
        zh: '不会执行也不会重写语义，只调整空白与换行。字符串字面量中的内容保持原样。',
        en: 'Nothing is executed and semantics are untouched — only whitespace and line breaks change. String literals are preserved.',
      },
    },
    {
      question: { zh: '支持哪些方言？', en: 'Which dialects are supported?' },
      answer: {
        zh: '这是基于关键字的排版工具，因此 MySQL、PostgreSQL、SQLite、SQL Server 等常见语法都能处理；方言特有的高级语法不会被拆分。',
        en: 'Formatting is keyword-based, so MySQL, PostgreSQL, SQLite and SQL Server queries all work; dialect-specific advanced syntax is simply left intact.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <TextTool
      ref="tool"
      v-model="input"
      input-label="SQL"
      output-label="Formatted SQL"
      placeholder="select * from users where id = 1"
      filename="query.sql"
      :error="error"
    >
      <template #input-actions>
        <button type="button" class="tb-btn tb-btn--sm" @click="input = sample; apply((v) => formatSql(v))">{{ t('common.example') }}</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="apply((v) => formatSql(v))">{{ locale === 'zh' ? '美化' : 'Format' }}</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="apply(minifySql)">{{ locale === 'zh' ? '压缩' : 'Minify' }}</button>
      </template>
    </TextTool>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>