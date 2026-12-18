/** Pure text transformations. Every function is total: it never throws on bad input. */

export function removeDuplicateLines(text: string, options: { ignoreCase?: boolean; trim?: boolean } = {}): string {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const key = options.trim ? line.trim() : line
    const normalized = options.ignoreCase ? key.toLowerCase() : key
    if (seen.has(normalized)) continue
    seen.add(normalized)
    out.push(line)
  }
  return out.join('\n')
}

export type SortMode = 'alpha' | 'numeric' | 'length' | 'natural'

export function sortLines(
  text: string,
  options: { mode?: SortMode; descending?: boolean; caseSensitive?: boolean } = {},
): string {
  const { mode = 'alpha', descending = false, caseSensitive = false } = options
  const lines = text.split(/\r?\n/)
  const collator = new Intl.Collator(undefined, { numeric: mode === 'natural', sensitivity: caseSensitive ? 'variant' : 'base' })

  const sorted = [...lines].sort((a, b) => {
    if (mode === 'numeric') {
      const na = Number.parseFloat(a.replace(/[^0-9.\-]/g, ''))
      const nb = Number.parseFloat(b.replace(/[^0-9.\-]/g, ''))
      if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb
    }
    if (mode === 'length') {
      const diff = a.length - b.length
      if (diff !== 0) return diff
    }
    return collator.compare(a, b)
  })

  return (descending ? sorted.reverse() : sorted).join('\n')
}

export function removeEmptyLines(text: string, options: { collapseSpaces?: boolean; trimLines?: boolean } = {}): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      let next = line
      if (options.trimLines) next = next.trim()
      else next = next.replace(/[ \t]+$/, '')
      if (options.collapseSpaces) next = next.replace(/[ \t]{2,}/g, ' ')
      return next
    })
    .filter((line) => line.trim() !== '')
    .join('\n')
}

export interface TextStats {
  characters: number
  charactersNoSpaces: number
  words: number
  lines: number
  paragraphs: number
  cjk: number
  latin: number
  digits: number
  spaces: number
  bytes: number
}

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/gu
const LATIN = /[A-Za-z]/gu
const DIGITS = /[0-9]/gu

export function analyzeText(text: string): TextStats {
  const words = text.trim() ? text.trim().split(/\s+/u).filter(Boolean).length : 0
  const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((block) => block.trim()).length : 0
  return {
    characters: [...text].length,
    charactersNoSpaces: text.replace(/\s/gu, '').length,
    words,
    lines: text === '' ? 0 : text.split(/\r?\n/).length,
    paragraphs,
    cjk: (text.match(CJK) ?? []).length,
    latin: (text.match(LATIN) ?? []).length,
    digits: (text.match(DIGITS) ?? []).length,
    spaces: (text.match(/\s/gu) ?? []).length,
    bytes: new TextEncoder().encode(text).length,
  }
}

export type ChangeType = 'equal' | 'add' | 'remove'

export interface DiffLine {
  type: ChangeType
  value: string
}

/** LCS-based line diff. Guarded against pathological sizes. */
export function diffLines(left: string, right: string, maxLines = 4000): DiffLine[] {
  const a = left.split(/\r?\n/)
  const b = right.split(/\r?\n/)
  if (a.length > maxLines || b.length > maxLines) {
    throw new Error(`Input too large for diff (limit ${maxLines} lines per side)`)
  }

  const matrix: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      matrix[i][j] = a[i] === b[j] ? matrix[i + 1][j + 1] + 1 : Math.max(matrix[i + 1][j], matrix[i][j + 1])
    }
  }

  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ type: 'equal', value: a[i] })
      i += 1
      j += 1
    } else if (matrix[i + 1][j] >= matrix[i][j + 1]) {
      out.push({ type: 'remove', value: a[i] })
      i += 1
    } else {
      out.push({ type: 'add', value: b[j] })
      j += 1
    }
  }
  while (i < a.length) {
    out.push({ type: 'remove', value: a[i] })
    i += 1
  }
  while (j < b.length) {
    out.push({ type: 'add', value: b[j] })
    j += 1
  }
  return out
}

export interface DiffSummary {
  added: number
  removed: number
  unchanged: number
}

export function summarizeDiff(lines: DiffLine[]): DiffSummary {
  const summary: DiffSummary = { added: 0, removed: 0, unchanged: 0 }
  for (const line of lines) {
    if (line.type === 'add') summary.added += 1
    else if (line.type === 'remove') summary.removed += 1
    else summary.unchanged += 1
  }
  return summary
}

export type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant'

function words(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9\u4e00-\u9fff]+/u)
    .filter(Boolean)
}

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase()
    case 'lower':
      return text.toLowerCase()
    case 'title':
      return text.replace(/\b([\p{L}])([\p{L}]*)/gu, (_m, first: string, rest: string) => first.toUpperCase() + rest.toLowerCase())
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (match) => match.toUpperCase())
    case 'camel': {
      const parts = words(text).map((word) => word.toLowerCase())
      return parts.map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1))).join('')
    }
    case 'pascal':
      return words(text)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('')
    case 'snake':
      return words(text).map((word) => word.toLowerCase()).join('_')
    case 'kebab':
      return words(text).map((word) => word.toLowerCase()).join('-')
    case 'constant':
      return words(text).map((word) => word.toUpperCase()).join('_')
    default:
      return text
  }
}

const ZH_PUNCT = '，。！？；：（）【】《》“”‘’—…、　'
const EN_PUNCT = ',.!?;:()[]<>""\'\'-..., '

const ZH_TO_EN: Record<string, string> = {
  '，': ',', '。': '.', '！': '!', '？': '?', '；': ';', '：': ':', '（': '(', '）': ')',
  '【': '[', '】': ']', '《': '<', '》': '>', '“': '"', '”': '"', '‘': "'", '’': "'",
  '—': '-', '…': '...', '、': ',', '　': ' ',
}
const EN_TO_ZH: Record<string, string> = {
  ',': '，', '.': '。', '!': '！', '?': '？', ';': '；', ':': '：', '(': '（', ')': '）',
  '[': '【', ']': '】', '<': '《', '>': '》', '"': '“', "'": '‘', '-': '—',
}

export function toHalfWidth(text: string): string {
  return text.replace(/[\uff01-\uff5e]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, ' ')
}

export function toFullWidth(text: string): string {
  return text.replace(/[!-~]/g, (char) => String.fromCharCode(char.charCodeAt(0) + 0xfee0)).replace(/ /g, '\u3000')
}

export type PunctuationDirection = 'zh2en' | 'en2zh' | 'half' | 'full'

export function convertPunctuation(text: string, direction: PunctuationDirection): string {
  if (direction === 'half') return toHalfWidth(text)
  if (direction === 'full') return toFullWidth(text)
  const map = direction === 'zh2en' ? ZH_TO_EN : EN_TO_ZH
  return [...text].map((char) => map[char] ?? char).join('')
}

export function findReplace(
  text: string,
  find: string,
  replacement: string,
  options: { regex?: boolean; caseSensitive?: boolean } = {},
): string {
  if (!find) return text
  if (options.regex) {
    const flags = options.caseSensitive ? 'g' : 'gi'
    return text.replace(new RegExp(find, flags), replacement)
  }
  if (options.caseSensitive) return text.split(find).join(replacement)
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(escaped, 'gi'), replacement)
}

export function joinLines(lines: string, delimiter: string): string {
  return lines
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(delimiter)
}

export function splitText(text: string, delimiter: string): string {
  if (!delimiter) return text
  return text.split(delimiter).join('\n')
}

export const ZH_PUNCTUATION = ZH_PUNCT
export const EN_PUNCTUATION = EN_PUNCT