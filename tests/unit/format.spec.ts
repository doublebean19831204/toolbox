import { describe, expect, it } from 'vitest'
import {
  formatCss,
  formatHtml,
  formatJson,
  formatSql,
  formatXml,
  minifyCss,
  minifyHtml,
  minifyJavaScript,
  minifyJson,
  minifySql,
  minifyXml,
  parseJson,
  tokenizeJs,
} from '@/core/format'

describe('JSON', () => {
  it('formats with the requested indent', () => {
    expect(formatJson('{"a":1}', 2)).toBe('{\n  "a": 1\n}')
    expect(formatJson('{"a":1}', 4)).toBe('{\n    "a": 1\n}')
  })

  it('minifies', () => {
    expect(minifyJson('{ "a" : 1 }')).toBe('{"a":1}')
  })

  it('reports a line and column for syntax errors', () => {
      // Newer V8 dropped the position from its message, so the locator must work
      // from the source text alone.
    expect(() => parseJson('{\n  "a": 1,\n}')).toThrow(/line \d+, column \d+/)
      expect(() => parseJson('{"a":}')).toThrow(/line 1, column 6/)
      expect(() => parseJson('{"a": 1}{}')).toThrow(/line 1, column \d+/)
  })

  it('rejects empty input', () => {
    expect(() => parseJson('   ')).toThrow(/empty/i)
  })
})

describe('XML', () => {
  const xml = '<root><a>1</a><b/></root>'

  it('indents nested tags', () => {
    expect(formatXml(xml)).toBe('<root>\n  <a>1</a>\n  <b/>\n</root>')
  })

  it('minifies back to one line', () => {
    expect(minifyXml(formatXml(xml))).toBe(xml)
  })

  it('detects mismatched closing tags', () => {
    expect(() => formatXml('<a><b></a></b>')).toThrow(/Mismatched tag/)
  })

  it('detects unclosed tags', () => {
    expect(() => formatXml('<a><b>')).toThrow(/Unclosed tag/)
  })
})

describe('HTML', () => {
  it('indents nested elements and honours void elements', () => {
    const out = formatHtml('<div><img src="a"><p>hi</p></div>')
    expect(out).toBe('<div>\n  <img src="a">\n  <p>hi</p>\n</div>')
  })

  it('strips comments when minifying but keeps conditional comments', () => {
    expect(minifyHtml('<div> <!-- gone --> </div>')).toBe('<div></div>')
    expect(minifyHtml('<!--[if IE]><p><![endif]-->')).toContain('[if IE]')
  })
})

describe('CSS', () => {
  it('expands rules onto separate lines', () => {
    expect(formatCss('.a{color:red}')).toBe('.a {\n  color: red;\n}')
  })

  it('minifies', () => {
    expect(minifyCss('.a {\n  color: red;\n}')).toBe('.a{color:red}')
  })

  it('throws on unbalanced braces', () => {
    expect(() => formatCss('.a{color:red')).toThrow(/Unbalanced braces/)
  })

  it('keeps calc() operator spacing so output stays valid', () => {
    expect(minifyCss('.a { width: calc(100% - 10px); }')).toBe('.a{width:calc(100% - 10px)}')
  })
})

describe('JavaScript minifier', () => {
  it('removes comments and redundant whitespace', () => {
    const out = minifyJavaScript('// lead\nconst a = 1;  /* mid */\nconst b = 2;')
    expect(out.code).toBe('const a=1;const b=2;')
  })

  it('preserves string and template contents verbatim', () => {
    const out = minifyJavaScript('const s = "a  b"; const t = `x   y`;')
    expect(out.code).toContain('"a  b"')
    expect(out.code).toContain('`x   y`')
  })

  it('does not merge tokens that would change meaning', () => {
    const out = minifyJavaScript('let a = 1; let b = a + +1;')
    expect(out.code).toBe('let a=1;let b=a+ +1;')
  })

  it('keeps regex literals intact', () => {
    const tokens = tokenizeJs('const re = /a\\/b/g;')
    const regex = tokens.find((token) => token.kind === 'regex')
    expect(regex?.value).toBe('/a\\/b/g')
  })

  it('reports the size reduction', () => {
    const result = minifyJavaScript('const value = 1; // comment\n')
    expect(result.originalSize).toBeGreaterThan(result.minifiedSize)
    expect(result.savedPercent).toBeGreaterThan(0)
  })

  it('throws on unterminated strings', () => {
    expect(() => minifyJavaScript('const s = "abc')).toThrow(/Unterminated/)
  })
})

describe('SQL formatter', () => {
  const query = 'select id from users where id = 1 order by id'

  it('breaks before major clauses', () => {
    const out = formatSql(query)
    expect(out.split('\n')).toEqual(['select id', 'FROM users', 'WHERE id = 1', 'ORDER BY id'])
  })

  it('minifies whitespace', () => {
    expect(minifySql('select  id\nfrom   users')).toBe('select id from users')
  })
})