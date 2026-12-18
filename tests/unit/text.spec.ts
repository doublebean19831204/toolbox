import { describe, expect, it } from 'vitest'
import {
  analyzeText,
  convertCase,
  convertPunctuation,
  diffLines,
  findReplace,
  removeDuplicateLines,
  removeEmptyLines,
  sortLines,
  summarizeDiff,
} from '@/core/text'

describe('removeDuplicateLines', () => {
  it('keeps the first occurrence and preserves order', () => {
    expect(removeDuplicateLines('b\na\nb\nc\na')).toBe('b\na\nc')
  })

  it('can ignore case and surrounding whitespace', () => {
    expect(removeDuplicateLines('Foo\n foo\nBAR', { ignoreCase: true, trim: true })).toBe('Foo\nBAR')
  })

  it('returns empty string for empty input', () => {
    expect(removeDuplicateLines('')).toBe('')
  })
})

describe('sortLines', () => {
  it('sorts alphabetically by default', () => {
    expect(sortLines('charlie\nalpha\nbravo')).toBe('alpha\nbravo\ncharlie')
  })

  it('supports natural ordering so item2 precedes item10', () => {
    expect(sortLines('item10\nitem2', { mode: 'natural' })).toBe('item2\nitem10')
  })

  it('sorts numerically by extracted value', () => {
    expect(sortLines('a10\nb2\nc1', { mode: 'numeric' })).toBe('c1\nb2\na10')
  })

  it('sorts by line length and can reverse', () => {
    expect(sortLines('ccc\na\nbb', { mode: 'length' })).toBe('a\nbb\nccc')
    expect(sortLines('a\nbb\nccc', { mode: 'length', descending: true })).toBe('ccc\nbb\na')
  })
})

describe('removeEmptyLines', () => {
  it('drops blank lines and trailing whitespace', () => {
    expect(removeEmptyLines('a  \n\n  \nb')).toBe('a\nb')
  })

  it('trims indentation when requested', () => {
    expect(removeEmptyLines('  a\n    b', { trimLines: true })).toBe('a\nb')
  })

  it('collapses repeated inner spaces', () => {
    expect(removeEmptyLines('a    b', { collapseSpaces: true })).toBe('a b')
  })
})

describe('analyzeText', () => {
  it('counts characters, words, lines and CJK glyphs', () => {
    const stats = analyzeText('hello 世界\n\nsecond line')
      expect(stats.characters).toBe(21)
    expect(stats.lines).toBe(3)
    expect(stats.paragraphs).toBe(2)
    expect(stats.cjk).toBe(2)
      // "hello", "世界", "second", "line" — CJK glyphs are not whitespace-split.
      expect(stats.words).toBe(4)
  })

  it('reports zeroes for empty input', () => {
    const stats = analyzeText('')
    expect(stats.lines).toBe(0)
    expect(stats.words).toBe(0)
    expect(stats.bytes).toBe(0)
  })

  it('counts UTF-8 bytes, not code units', () => {
    expect(analyzeText('中').bytes).toBe(3)
  })
})

describe('diffLines', () => {
  it('marks additions, removals and equality', () => {
    const lines = diffLines('a\nb', 'a\nc')
    expect(summarizeDiff(lines)).toEqual({ added: 1, removed: 1, unchanged: 1 })
  })

  it('treats identical input as fully unchanged', () => {
    const lines = diffLines('same', 'same')
    expect(lines).toEqual([{ type: 'equal', value: 'same' }])
  })

  it('throws instead of hanging on huge inputs', () => {
    const big = Array.from({ length: 5000 }, (_, i) => String(i)).join('\n')
    expect(() => diffLines(big, big)).toThrow(/too large/i)
  })
})

describe('convertCase', () => {
  it('handles simple cases', () => {
    expect(convertCase('Hello World', 'upper')).toBe('HELLO WORLD')
    expect(convertCase('Hello World', 'lower')).toBe('hello world')
  })

  it('splits words for identifier styles', () => {
    expect(convertCase('hello world', 'camel')).toBe('helloWorld')
    expect(convertCase('helloWorld', 'snake')).toBe('hello_world')
    expect(convertCase('hello-world', 'constant')).toBe('HELLO_WORLD')
    expect(convertCase('hello world', 'pascal')).toBe('HelloWorld')
  })

  it('leaves Chinese characters intact', () => {
    expect(convertCase('你好 world', 'camel')).toBe('你好World')
  })
})

describe('convertPunctuation', () => {
  it('maps CJK punctuation to ASCII', () => {
    expect(convertPunctuation('你好，世界。', 'zh2en')).toBe('你好,世界.')
  })

  it('maps ASCII punctuation to CJK', () => {
    expect(convertPunctuation('a,b.', 'en2zh')).toBe('a，b。')
  })

  it('converts full-width forms both ways', () => {
    expect(convertPunctuation('ＡＢＣ１２３', 'half')).toBe('ABC123')
    expect(convertPunctuation('ABC123', 'full')).toBe('ＡＢＣ１２３')
  })
})

describe('findReplace', () => {
  it('replaces literally and escapes regex metacharacters', () => {
    expect(findReplace('a.b', '.', '-')).toBe('a-b')
  })

  it('supports regex capture groups', () => {
    expect(findReplace('john@example.com', '(\\w+)@', '$1 at ', { regex: true })).toBe('john at example.com')
  })

  it('is case-insensitive unless asked otherwise', () => {
    expect(findReplace('Foo foo', 'foo', 'bar')).toBe('bar bar')
    expect(findReplace('Foo foo', 'foo', 'bar', { caseSensitive: true })).toBe('Foo bar')
  })
})