import { describe, expect, it } from 'vitest'
import {
  base64ToBytes,
  bytesToBase64,
  decodeBase64ToText,
  decodeJwt,
  describeJwtClaims,
  encodeTextToBase64,
  isLikelyBase64,
  parseQuery,
  stringifyQuery,
  textToUnicode,
  unicodeToText,
} from '@/core/encoding'

describe('base64', () => {
  it('round-trips UTF-8 text including Chinese', () => {
    const text = '你好, ToolBox ✓'
    expect(decodeBase64ToText(encodeTextToBase64(text))).toBe(text)
  })

  it('round-trips arbitrary bytes', () => {
    const bytes = new Uint8Array([0, 1, 127, 128, 255])
    expect([...base64ToBytes(bytesToBase64(bytes))]).toEqual([...bytes])
  })

  it('rejects non-base64 input as unlikely', () => {
    expect(isLikelyBase64('not base64!!')).toBe(false)
    expect(isLikelyBase64('aGVsbG8=')).toBe(true)
  })

  it('ignores whitespace while decoding', () => {
    expect(decodeBase64ToText('aGVs\nbG8=')).toBe('hello')
  })
})

describe('URL helpers', () => {
  it('parses duplicate query keys into ordered pairs', () => {
    expect(parseQuery('?a=1&a=2&b=%E4%B8%AD')).toEqual([
      ['a', '1'],
      ['a', '2'],
      ['b', '中'],
    ])
  })

  it('serializes pairs back to a query string', () => {
    expect(stringifyQuery([['q', '中文'], ['page', '2']])).toBe('q=%E4%B8%AD%E6%96%87&page=2')
  })
})

describe('unicode conversion', () => {
  it('converts to JavaScript escapes and back', () => {
    const escaped = textToUnicode('你好', 'js')
    expect(escaped).toBe('\\u4F60\\u597D')
    expect(unicodeToText(escaped)).toBe('你好')
  })

  it('supports HTML entities and CSS escapes', () => {
    expect(textToUnicode('中', 'html')).toBe('&#x4E2D;')
    expect(unicodeToText('&#x4E2D;')).toBe('中')
    expect(unicodeToText('\\4E2D ')).toBe('中')
  })

  it('keeps ASCII untouched', () => {
    expect(textToUnicode('abc', 'js')).toBe('abc')
  })

  it('handles non-BMP characters without breaking surrogates', () => {
      // \uXXXX cannot hold an astral code point, so the braced form is emitted.
    const escaped = textToUnicode('😀', 'js')
      expect(escaped).toBe('\\u{1F600}')
    expect(unicodeToText(escaped)).toBe('😀')
  })
})

describe('JWT decoding', () => {
  const token =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJleHAiOjE3MDAwMDM2MDB9.c2lnbmF0dXJl'

  it('decodes header and payload', () => {
    const parts = decodeJwt(token)
    expect(parts.header).toEqual({ alg: 'HS256', typ: 'JWT' })
    expect(parts.payload).toMatchObject({ sub: '123', exp: 1700003600 })
  })

  it('throws on malformed tokens', () => {
    expect(() => decodeJwt('abc')).toThrow()
    expect(() => decodeJwt('a.b')).toThrow()
  })

  it('flags an expired exp claim', () => {
    const claims = describeJwtClaims({ exp: 1, iat: 0 })
    const exp = claims.find((claim) => claim.key === 'exp')
    expect(exp?.expired).toBe(true)
  })

  it('ignores non-numeric time claims', () => {
    expect(describeJwtClaims({ exp: 'soon' })).toEqual([])
  })
})