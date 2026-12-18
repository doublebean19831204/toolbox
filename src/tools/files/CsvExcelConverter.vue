<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { downloadBlob } from '@/core/file'
import { inferColumnType, parseCsv, toCsv, type CsvTable } from '@/core/csv'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()
const { t } = useI18n()

const table = ref<CsvTable | null>(null)
const sourceName = ref('')
const error = ref('')
const busy = ref(false)
const withBom = ref(true)

async function onFiles(incoming: File[]) {
  const file = incoming[0]
  if (!file) return
  table.value = null
  error.value = ''
  sourceName.value = file.name
  busy.value = true

  try {
    if (file.name.toLowerCase().endsWith('.csv')) {
      table.value = parseCsv(await file.text())
    } else {
      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(await file.arrayBuffer())
      const sheet = workbook.worksheets[0]
      if (!sheet) throw new Error(props.locale === 'zh' ? '工作表为空' : 'The workbook has no sheets')

      const headers: string[] = []
      const rows: string[][] = []
      sheet.eachRow((row, rowNumber) => {
        const values: string[] = []
        row.eachCell({ includeEmpty: true }, (cell) => {
          values.push(cellFormulaOrText(cell))
        })
        if (rowNumber === 1) headers.push(...values)
        else rows.push(values)
      })

      const width = Math.max(headers.length, ...rows.map((row) => row.length), 0)
      table.value = {
        headers: Array.from({ length: width }, (_, index) => headers[index] ?? `column_${index + 1}`),
        rows: rows.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? '')),
      }
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

/** Formulas are exported as their cached value; the formula itself is dropped. */
function cellFormulaOrText(cell: { value: unknown; text?: string }): string {
  const value = cell.value
  if (value === null || value === undefined) return ''
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>
    if ('result' in record && record.result !== undefined && record.result !== null) return String(record.result)
    if ('text' in record && typeof record.text === 'string') return record.text
    if ('richText' in record && Array.isArray(record.richText)) {
      return (record.richText as Array<{ text?: string }>).map((part) => part.text ?? '').join('')
    }
    if (value instanceof Date) return value.toISOString()
  }
  return String(value)
}

async function exportCsv() {
  if (!table.value) return
  const csv = toCsv(table.value, ',', withBom.value)
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'converted.csv')
}

async function exportXlsx() {
  if (!table.value) return
  busy.value = true
  error.value = ''
  try {
    const ExcelJS = (await import('exceljs')).default
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet('Sheet1')
    sheet.addRow(table.value.headers)
    for (const row of table.value.rows) {
      sheet.addRow(row.map((value) => (/^-?\d+(\.\d+)?$/.test(value) ? Number(value) : value)))
    }
    const buffer = await workbook.xlsx.writeBuffer()
    downloadBlob(new Blob([buffer as unknown as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'converted.xlsx')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}

const columnTypes = ref<Array<{ header: string; type: string; sample: string[] }>>([])

function analyze() {
  if (!table.value) return
  columnTypes.value = table.value.headers.map((header, index) => {
    const values = table.value!.rows.map((row) => row[index] ?? '')
    return { header, type: inferColumnType(values), sample: values.slice(0, 3) }
  })
}

const help = {
  usage: {
    zh: '上传 CSV 可导出 Excel，上传 Excel 可导出 CSV。CSV 会自动识别逗号、分号、制表符与竖线分隔符；导出时可选择带 BOM，便于 Excel 正确识别中文。',
    en: 'Upload CSV to export Excel, or Excel to export CSV. Delimiters (comma, semicolon, tab, pipe) are auto-detected, and the export can include a BOM so Excel reads Chinese correctly.',
  },
  faq: [
    {
      question: { zh: '公式会保留吗？', en: 'Are formulas preserved?' },
      answer: {
        zh: '不会。转换时使用单元格的计算结果，因为 CSV 无法存储公式。',
        en: 'No. The cell\'s computed value is used because CSV cannot store formulas.',
      },
    },
    {
      question: { zh: '前导零为什么会丢失？', en: 'Why are leading zeros lost?' },
      answer: {
        zh: 'Excel 会把纯数字列当成数值。导出时可先加前缀或保持 CSV 为文本格式，避免丢失前导零。',
        en: 'Excel treats numeric columns as numbers. Prefix the value or keep the CSV as text to preserve leading zeros.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" :hint="locale === 'zh' ? 'CSV 或 XLSX，单个最大 50 MB' : 'CSV or XLSX, 50 MB each'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-error err">{{ error }}</p>
    <p v-if="busy" class="tb-hint busy">{{ t('common.loading') }}</p>

    <TerminalPanel v-if="table" :title="sourceName" class="panel">
      <template #actions>
        <label class="tb-checkbox"><input v-model="withBom" type="checkbox" />BOM</label>
        <button type="button" class="tb-btn tb-btn--sm" @click="exportCsv">CSV</button>
        <button type="button" class="tb-btn tb-btn--sm tb-btn--primary" @click="exportXlsx">XLSX</button>
        <button type="button" class="tb-btn tb-btn--sm" @click="analyze">{{ locale === 'zh' ? '分析列' : 'Analyze' }}</button>
      </template>

      <p class="meta">
        {{ table.rows.length }} {{ locale === 'zh' ? '行' : 'rows' }} × {{ table.headers.length }}
        {{ locale === 'zh' ? '列' : 'columns' }}
      </p>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th v-for="header in table.headers" :key="header">{{ header }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in table.rows.slice(0, 20)" :key="index">
              <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="table.rows.length > 20" class="tb-hint">
        {{ locale === 'zh' ? '仅预览前 20 行' : 'Preview limited to the first 20 rows' }}
      </p>

      <div v-if="columnTypes.length" class="types">
        <div v-for="column in columnTypes" :key="column.header" class="types__row">
          <code>{{ column.header }}</code>
          <span class="tb-tag">{{ column.type }}</span>
          <em>{{ column.sample.join(' · ') }}</em>
        </div>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.err,
.busy {
  margin-top: 12px;
}

.panel {
  margin-top: 14px;
}

.meta {
  margin: 0 0 10px;
  font-family: var(--tb-font-mono);
  font-size: 12px;
  color: var(--tb-cyan);
}

.table-wrap {
  overflow: auto;
  max-height: 340px;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
}

.table th,
.table td {
  padding: 5px 9px;
  border-bottom: 1px solid var(--tb-border);
  border-right: 1px solid var(--tb-border);
  text-align: left;
  white-space: nowrap;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.table th {
  position: sticky;
  top: 0;
  background: var(--tb-bg-alt);
  color: var(--tb-cyan);
}

.types {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.types__row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--tb-font-mono);
  font-size: 11.5px;
  color: var(--tb-text-dim);
}

.types__row code {
  color: var(--tb-text);
  min-width: 90px;
}

.types__row em {
  font-style: normal;
  opacity: 0.75;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>