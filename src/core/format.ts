/** Formatters. Each one is pure and reports errors as thrown `Error`s with positions. */

// ---------- JSON ----------
export function formatJson(input: string, indent = 2): string {
  return JSON.stringify(parseJson(input), null, indent)
}

export function minifyJson(input: string): string {
  return JSON.stringify(parseJson(input))
}

export function parseJson(input: string): unknown {
  const text = input.trim()
  if (!text) throw new Error('Input is empty')
  try {
    return JSON.parse(text) as unknown
  } catch (error) {
    throw new Error(describeJsonError(text, error))
  }
}

/**
 * V8 used to report a position, e.g. `Unexpected token } in JSON at position 42`
 * or `... (line 3 column 5)`. Newer builds dropped it entirely
 * (`Unexpected token '}', "..." is not valid JSON`), so when no position is
 * found we locate the first structural error ourselves.
 */
function describeJsonError(text: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)

  const lineCol = /line (\d+) column (\d+)/i.exec(message)
  if (lineCol) return `${message} → line ${lineCol[1]}, column ${lineCol[2]}`

  const position = /position (\d+)/i.exec(message)
  if (position) {
    const located = offsetToLineColumn(text, Number(position[1]))
    return `${message} → line ${located.line}, column ${located.column}`
  }

  const guessed = locateJsonError(text)
  return guessed ? `${message} → line ${guessed.line}, column ${guessed.column}` : message
}

function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, offset)
  return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') }
}

/** Minimal JSON validator that reports the index of the first structural error. */
function locateJsonError(text: string): { line: number; column: number } | null {
  let index = 0

  const fail = (): never => {
    throw { jsonErrorIndex: index }
  }

  const skipWhitespace = () => {
    while (index < text.length && /[\s]/.test(text[index])) index += 1
  }

  const parseString = () => {
    if (text[index] !== '"') fail()
    index += 1
    while (index < text.length) {
      const char = text[index]
      if (char === '\\') {
        index += 2
        continue
      }
      index += 1
      if (char === '"') return
      if (char === '\n') fail()
    }
    fail()
  }

  const parseValue = (): void => {
    skipWhitespace()
    const char = text[index]

    if (char === '{') {
      index += 1
      skipWhitespace()
      if (text[index] === '}') {
        index += 1
        return
      }
      for (;;) {
        skipWhitespace()
        parseString()
        skipWhitespace()
        if (text[index] !== ':') fail()
        index += 1
        parseValue()
        skipWhitespace()
        if (text[index] === ',') {
          index += 1
          continue
        }
        if (text[index] === '}') {
          index += 1
          return
        }
        fail()
      }
    }

    if (char === '[') {
      index += 1
      skipWhitespace()
      if (text[index] === ']') {
        index += 1
        return
      }
      for (;;) {
        parseValue()
        skipWhitespace()
        if (text[index] === ',') {
          index += 1
          continue
        }
        if (text[index] === ']') {
          index += 1
          return
        }
        fail()
      }
    }

    if (char === '"') {
      parseString()
      return
    }

    if (char === 't' && text.startsWith('true', index)) {
      index += 4
      return
    }
    if (char === 'f' && text.startsWith('false', index)) {
      index += 5
      return
    }
    if (char === 'n' && text.startsWith('null', index)) {
      index += 4
      return
    }

    const number = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(index))
    if (number) {
      index += number[0].length
      return
    }

    fail()
  }

  try {
    parseValue()
    skipWhitespace()
    if (index < text.length) fail()
    return null
  } catch (caught) {
    if (typeof caught === 'object' && caught !== null && 'jsonErrorIndex' in caught) {
      return offsetToLineColumn(text, Number((caught as { jsonErrorIndex: number }).jsonErrorIndex))
    }
    return null
  }
}

// ---------- XML ----------
export function formatXml(input: string, indent = 2): string {
  const tokens = tokenizeXml(input)
  const pad = ' '.repeat(indent)
  const lines: string[] = []
  let depth = 0

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]

    if (token.kind === 'open') {
        // Keep inline content on one line so `<a>text</a>` isn't exploded.
        const text = tokens[index + 1]
        const close = tokens[index + 2]
        if (text?.kind === 'text' && close?.kind === 'close') {
          lines.push(pad.repeat(depth) + token.raw + text.raw.trim() + close.raw)
          index += 2
          continue
        }
      lines.push(pad.repeat(depth) + token.raw)
      depth += 1
    } else if (token.kind === 'close') {
      depth = Math.max(0, depth - 1)
      lines.push(pad.repeat(depth) + token.raw)
    } else if (token.kind === 'self' || token.kind === 'decl' || token.kind === 'comment' || token.kind === 'cdata') {
      lines.push(pad.repeat(depth) + token.raw)
    } else {
      lines.push(pad.repeat(depth) + token.raw.trim())
    }
  }
  return lines.join('\n')
}

export function minifyXml(input: string): string {
  return tokenizeXml(input)
    .map((token) => (token.kind === 'text' ? token.raw.trim() : token.raw))
    .join('')
}

type XmlTokenKind = 'decl' | 'comment' | 'open' | 'close' | 'self' | 'text' | 'cdata'

interface XmlToken {
  kind: XmlTokenKind
  raw: string
}

export function tokenizeXml(input: string): XmlToken[] {
  const text = input.trim()
  if (!text) throw new Error('Input is empty')

  const tokens: XmlToken[] = []
  let index = 0
  const open: string[] = []

  while (index < text.length) {
    const next = text.indexOf('<', index)
    if (next === -1) {
      const tail = text.slice(index)
      if (tail.trim()) tokens.push({ kind: 'text', raw: tail })
      break
    }
    if (next > index) {
      const chunk = text.slice(index, next)
      if (chunk.trim()) tokens.push({ kind: 'text', raw: chunk })
    }

    const end = text.indexOf('>', next)
    if (end === -1) throw new Error(`Unclosed tag at offset ${next}`)
    const raw = text.slice(next, end + 1)

    if (raw.startsWith('<?')) tokens.push({ kind: 'decl', raw })
    else if (raw.startsWith('<!--')) {
      const commentEnd = text.indexOf('-->', next)
      if (commentEnd === -1) throw new Error('Unclosed comment')
      tokens.push({ kind: 'comment', raw: text.slice(next, commentEnd + 3) })
      index = commentEnd + 3
      continue
    } else if (raw.startsWith('<![CDATA[')) {
      const cdataEnd = text.indexOf(']]>', next)
      if (cdataEnd === -1) throw new Error('Unclosed CDATA section')
      tokens.push({ kind: 'cdata', raw: text.slice(next, cdataEnd + 3) })
      index = cdataEnd + 3
      continue
    } else if (raw.startsWith('</')) {
      const name = raw.slice(2, -1).trim()
      const expected = open.pop()
      if (expected && expected !== name) {
        throw new Error(`Mismatched tag: </${name}> closes <${expected}>`)
      }
      tokens.push({ kind: 'close', raw })
    } else if (raw.endsWith('/>')) {
      tokens.push({ kind: 'self', raw })
    } else if (!raw.startsWith('<!')) {
      const name = /^<([^\s/>]+)/.exec(raw)?.[1]
      if (name) open.push(name)
      tokens.push({ kind: 'open', raw })
    } else {
      tokens.push({ kind: 'decl', raw })
    }

    index = end + 1
  }

  if (open.length) throw new Error(`Unclosed tag: <${open[open.length - 1]}>`)
  return tokens
}

// ---------- HTML (treated as text; never injected) ----------
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
])

export function formatHtml(input: string, indent = 2): string {
  const text = input.trim()
  if (!text) throw new Error('Input is empty')

  const tokens = (text.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g) ?? [])
    .map((token) => token.trim())
    .filter(Boolean)

  const pad = ' '.repeat(indent)
  const lines: string[] = []
  let depth = 0

  const isTag = (token: string) => /^</.test(token)
  const isClose = (token: string) => /^<\//.test(token)
  const isComment = (token: string) => /^<!--/.test(token)
  const isDecl = (token: string) => /^<!/.test(token)
  const nameOf = (token: string) => /^<\/?([a-zA-Z][\w:-]*)/.exec(token)?.[1]?.toLowerCase() ?? ''
  const isVoid = (token: string) => /\/>$/.test(token) || VOID_ELEMENTS.has(nameOf(token))

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]

    if (!isTag(token)) {
      lines.push(pad.repeat(depth) + token)
      continue
    }

    if (isClose(token)) {
      depth = Math.max(0, depth - 1)
      lines.push(pad.repeat(depth) + token)
      continue
    }

    // `<p>text</p>` stays on one line; only block nesting is exploded.
    const value = tokens[index + 1]
    const close = tokens[index + 2]
    if (!isVoid(token) && value && !isTag(value) && close && isClose(close)) {
      lines.push(pad.repeat(depth) + token + value + close)
      index += 2
      continue
    }

    lines.push(pad.repeat(depth) + token)
    if (!isVoid(token) && !isComment(token) && !isDecl(token)) depth += 1
  }

  return lines.join('\n')
}

export function minifyHtml(input: string): string {
  return input
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

// ---------- CSS ----------
export function formatCss(input: string, indent = 2): string {
  const text = stripCssComments(input).trim()
  if (!text) throw new Error('Input is empty')

  const pad = ' '.repeat(indent)
  const lines: string[] = []
  let depth = 0
  let buffer = ''

  const flush = () => {
    const value = buffer.trim()
    if (value) {
      const padded = value.includes(': ') ? value : value.replace(/:\s*/, ': ')
      lines.push(pad.repeat(depth) + (padded.endsWith(';') ? padded : `${padded};`))
    }
    buffer = ''
  }

  for (const char of text) {
    if (char === '{') {
      const head = buffer.trim()
      buffer = ''
      lines.push(pad.repeat(depth) + (head ? `${head} {` : '{'))
      depth += 1
    } else if (char === '}') {
      flush()
      depth = Math.max(0, depth - 1)
      lines.push(pad.repeat(depth) + '}')
    } else if (char === ';') {
      buffer += char
      flush()
    } else {
      buffer += char
    }
  }
  flush()

  const open = (text.match(/{/g) ?? []).length
  const close = (text.match(/}/g) ?? []).length
  if (open !== close) throw new Error(`Unbalanced braces: ${open} "{" vs ${close} "}"`)

  return lines.join('\n')
}

export function minifyCss(input: string): string {
  return stripCssComments(input)
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}

function stripCssComments(input: string): string {
  return input.replace(/\/\*[\s\S]*?\*\//g, '')
}

// ---------- JavaScript (comment + whitespace removal; identifiers untouched) ----------
type JsKind = 'ident' | 'number' | 'string' | 'template' | 'regex' | 'punct' | 'comment'

interface JsToken {
  kind: JsKind
  value: string
}

const REGEX_PRECEDERS = new Set([
  '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '<', '>', '~', '^', '=>',
])

/**
 * Tokenizes JavaScript far enough to remove comments and redundant whitespace
 * without corrupting strings, template literals or regex literals. This is a
 * "compact" minifier: it does not rename identifiers or remove dead code, which
 * keeps behaviour identical and avoids needing a full AST.
 */
export function tokenizeJs(input: string): JsToken[] {
  const tokens: JsToken[] = []
  let index = 0
  let lastSignificant = ''

  const push = (kind: JsKind, value: string) => {
    tokens.push({ kind, value })
    if (kind !== 'comment') lastSignificant = value
  }

  while (index < input.length) {
    const char = input[index]

    if (/\s/.test(char)) {
      index += 1
      continue
    }

    if (char === '/' && input[index + 1] === '/') {
      const end = input.indexOf('\n', index)
      index = end === -1 ? input.length : end
      continue
    }

    if (char === '/' && input[index + 1] === '*') {
      const end = input.indexOf('*/', index + 2)
      if (end === -1) throw new Error('Unclosed block comment')
      index = end + 2
      continue
    }

    if (char === '"' || char === "'") {
      let cursor = index + 1
      let value = char
      while (cursor < input.length) {
        const current = input[cursor]
        value += current
        if (current === '\\') {
          value += input[cursor + 1] ?? ''
          cursor += 2
          continue
        }
        cursor += 1
        if (current === char) break
      }
      if (!value.endsWith(char) || value.length === 1) throw new Error('Unterminated string literal')
      push('string', value)
      index = cursor
      continue
    }

    if (char === '`') {
      let cursor = index + 1
      let value = '`'
      let depth = 0
      while (cursor < input.length) {
        const current = input[cursor]
        value += current
        if (current === '\\') {
          value += input[cursor + 1] ?? ''
          cursor += 2
          continue
        }
        if (current === '$' && input[cursor + 1] === '{') {
          value += '{'
          depth += 1
          cursor += 2
          continue
        }
        if (current === '}' && depth > 0) depth -= 1
        cursor += 1
        if (current === '`' && depth === 0) break
      }
      if (!value.endsWith('`')) throw new Error('Unterminated template literal')
      push('template', value)
      index = cursor
      continue
    }

    if (char === '/' && isRegexStart(lastSignificant)) {
      let cursor = index + 1
      let value = '/'
      let inClass = false
      let closed = false
      while (cursor < input.length) {
        const current = input[cursor]
        value += current
        if (current === '\\') {
          value += input[cursor + 1] ?? ''
          cursor += 2
          continue
        }
        if (current === '[') inClass = true
        else if (current === ']') inClass = false
        else if (current === '/' && !inClass) {
          closed = true
          cursor += 1
          break
        } else if (current === '\n') break
        cursor += 1
      }
      if (closed) {
        while (cursor < input.length && /[a-z]/i.test(input[cursor])) {
          value += input[cursor]
          cursor += 1
        }
        push('regex', value)
        index = cursor
        continue
      }
    }

    if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(input[index + 1] ?? ''))) {
      let cursor = index
      let value = ''
      while (cursor < input.length && /[0-9a-fA-FxXoObBeE._n]/.test(input[cursor])) {
        if ((input[cursor] === 'e' || input[cursor] === 'E') && /[+-]/.test(input[cursor + 1] ?? '')) {
          value += input[cursor] + input[cursor + 1]
          cursor += 2
          continue
        }
        value += input[cursor]
        cursor += 1
      }
      push('number', value)
      index = cursor
      continue
    }

    if (/[A-Za-z_$\u0080-\uffff]/.test(char)) {
      let cursor = index
      let value = ''
      while (cursor < input.length && /[A-Za-z0-9_$\u0080-\uffff]/.test(input[cursor])) {
        value += input[cursor]
        cursor += 1
      }
      push('ident', value)
      index = cursor
      continue
    }

    push('punct', char)
    index += 1
  }

  return tokens
}

function isRegexStart(previous: string): boolean {
  if (!previous) return true
  if (REGEX_PRECEDERS.has(previous)) return true
  return /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(previous)
}

export interface MinifyResult {
  code: string
  originalSize: number
  minifiedSize: number
  savedPercent: number
}

const NEEDS_SPACE_BEFORE = /^[A-Za-z0-9_$]$/
const NEEDS_SPACE_AFTER = /[A-Za-z0-9_$]$/
const KEYWORDS_NEEDING_SPACE = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await', 'let', 'const', 'var', 'class', 'extends', 'function'])

export function minifyJavaScript(input: string): MinifyResult {
  const tokens = tokenizeJs(input)
  if (!tokens.length) throw new Error('Input is empty')

  let out = ''
  let previous: JsToken | undefined

  for (const token of tokens) {
    if (previous) {
      const a = previous.value
      const b = token.value
      const ambiguous =
        (NEEDS_SPACE_BEFORE.test(b[0] ?? '') && NEEDS_SPACE_AFTER.test(a)) ||
        (KEYWORDS_NEEDING_SPACE.has(a) && NEEDS_SPACE_BEFORE.test(b[0] ?? '')) ||
        (a === '+' && b === '+') ||
        (a === '-' && b === '-') ||
        (a === '/' && (b === '/' || b === '*'))

      if (ambiguous) out += ' '
    }
    out += token.value
    previous = token
  }

  const originalSize = input.length
  const minifiedSize = out.length
  return {
    code: out,
    originalSize,
    minifiedSize,
    savedPercent: originalSize === 0 ? 0 : Math.round(((originalSize - minifiedSize) / originalSize) * 1000) / 10,
  }
}

// ---------- SQL ----------
const SQL_BREAK_BEFORE = [
  'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'VALUES', 'SET',
  'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'JOIN', 'UNION ALL', 'UNION',
]

/** Lightweight structural SQL formatter; avoids pulling a 200 kB parser. */
export function formatSql(input: string, indent = 2): string {
  let text = input.replace(/\s+/g, ' ').trim()
  if (!text) throw new Error('Input is empty')

  // Break before major clauses and normalize the keyword to uppercase.
  for (const keyword of SQL_BREAK_BEFORE) {
      text = text.replace(new RegExp(`\\s+(${keyword})\\s+`, 'gi'), (_match, found: string) => `\n${found.toUpperCase()} `)
  }
    text = text.replace(/\s+(AND|OR)\s+/gi, (_match, found: string) => `\n${' '.repeat(indent)}${found.toUpperCase()} `)
  text = text.replace(/,\s*/g, `,\n${' '.repeat(indent)}`)

  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}

export function minifySql(input: string): string {
  const text = input.trim()
  if (!text) throw new Error('Input is empty')
  return text.replace(/\s+/g, ' ').replace(/\s*([(),])\s*/g, '$1').trim()
}