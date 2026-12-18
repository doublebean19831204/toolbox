/**
 * Minimal RFC 4180-compliant CSV parsing/serialization. Handles quoted fields,
 * embedded commas, doubled quotes and CRLF line endings. Kept dependency-free
 * so the CSV tools don't need a parser bundle.
 */

export interface CsvTable {
  headers: string[]
  rows: string[][]
}

export function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/).find((line) => line.trim() !== '') ?? ''
  const candidates = [',', ';', '\t', '|']
  let best = ','
  let bestCount = -1
  for (const candidate of candidates) {
    const count = firstLine.split(candidate).length - 1
    if (count > bestCount) {
      best = candidate
      bestCount = count
    }
  }
  return best
}

/** Tokenizes CSV text into records without interpreting semantics. */
export function parseCsvRecords(text: string, delimiter = ','): string[][] {
  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false

  const input = text.replace(/^\ufeff/, '')

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]

    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"'
          index += 1
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      inQuotes = true
      continue
    }

    if (char === delimiter) {
      record.push(field)
      field = ''
      continue
    }

    if (char === '\r') {
      if (input[index + 1] === '\n') index += 1
      record.push(field)
      records.push(record)
      record = []
      field = ''
      continue
    }

    if (char === '\n') {
      record.push(field)
      records.push(record)
      record = []
      field = ''
      continue
    }

    field += char
  }

  if (field !== '' || record.length) {
    record.push(field)
    records.push(record)
  }

  return records.filter((row) => !(row.length === 1 && row[0] === ''))
}

export function parseCsv(text: string, delimiter?: string): CsvTable {
  const actualDelimiter = delimiter ?? detectDelimiter(text)
  const records = parseCsvRecords(text, actualDelimiter)
  if (!records.length) return { headers: [], rows: [] }

  const [headers, ...rows] = records
  const width = Math.max(headers.length, ...rows.map((row) => row.length), 0)
  const paddedHeaders = Array.from({ length: width }, (_, index) => headers[index] ?? `column_${index + 1}`)
  const paddedRows = rows.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ''))

  return { headers: paddedHeaders, rows: paddedRows }
}

function escapeField(value: string, delimiter: string): string {
  if (value.includes('"')) return `"${value.replace(/"/g, '""')}"`
  if (value.includes(delimiter) || /[\r\n]/.test(value)) return `"${value}"`
  return value
}

export function toCsv(table: CsvTable, delimiter = ',', withBom = false): string {
  const lines = [table.headers.join(delimiter)]
  for (const row of table.rows) {
    lines.push(row.map((value) => escapeField(value, delimiter)).join(delimiter))
  }
  const body = lines.join('\r\n')
  return withBom ? `\ufeff${body}` : body
}

/** Column-type inference used to warn about accidental leading zeros etc. */
export type ColumnType = 'number' | 'text' | 'date' | 'mixed'

export function inferColumnType(values: string[]): ColumnType {
  const filled = values.filter((value) => value.trim() !== '')
  if (!filled.length) return 'text'

  const numeric = filled.every((value) => /^-?\d+(\.\d+)?$/.test(value.trim()))
  if (numeric) return 'number'

  const dates = filled.every((value) => /^\d{4}-\d{2}-\d{2}([ T].*)?$/.test(value.trim()))
  if (dates) return 'date'

  return 'text'
}