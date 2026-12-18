import { describe, expect, it } from 'vitest'
import { detectDelimiter, inferColumnType, parseCsv, parseCsvRecords, toCsv } from '@/core/csv'
import { parseRanges } from '@/core/pdf'
import { detectEncoding, encodeText, decodeText } from '@/core/encodingDetect'
import { parseUserAgent } from '@/core/userAgent'

describe('CSV parsing', () => {
  it('parses a simple table', () => {
    expect(parseCsv('a,b\n1,2\n3,4')).toEqual({
      headers: ['a', 'b'],
      rows: [
        ['1', '2'],
        ['3', '4'],
      ],
    })
  })

  it('handles quoted fields with commas and doubled quotes', () => {
    const records = parseCsvRecords('name,note\n"Smith, John","says ""hi"""')
    expect(records[1]).toEqual(['Smith, John', 'says "hi"'])
  })

  it('handles CRLF line endings', () => {
    expect(parseCsv('a,b\r\n1,2\r\n').rows).toEqual([['1', '2']])
  })

  it('strips a UTF-8 BOM', () => {
    expect(parseCsv('\ufeffid,name\n1,x').headers).toEqual(['id', 'name'])
  })

  it('detects common delimiters', () => {
    expect(detectDelimiter('a;b;c')).toBe(';')
    expect(detectDelimiter('a\tb\tc')).toBe('\t')
    expect(detectDelimiter('a,b,c')).toBe(',')
  })

  it('pads ragged rows to a rectangle', () => {
    const table = parseCsv('a,b,c\n1,2')
    expect(table.rows[0]).toEqual(['1', '2', ''])
  })

  it('round-trips through toCsv with correct quoting', () => {
    const csv = toCsv({ headers: ['x'], rows: [['a,b'], ['plain']] })
    expect(csv).toBe('x\r\n"a,b"\r\nplain')
  })

  it('adds a BOM only when asked', () => {
    const table = { headers: ['x'], rows: [['1']] }
    expect(toCsv(table, ',', true).startsWith('\ufeff')).toBe(true)
    expect(toCsv(table, ',', false).startsWith('\ufeff')).toBe(false)
  })
})

describe('column type inference', () => {
  it('detects numbers, dates and text', () => {
    expect(inferColumnType(['1', '2.5'])).toBe('number')
    expect(inferColumnType(['2024-01-01', '2024-02-01'])).toBe('date')
    expect(inferColumnType(['a', '1'])).toBe('text')
  })

  it('ignores blank cells', () => {
    expect(inferColumnType(['', '7', ''])).toBe('number')
  })
})

describe('PDF page ranges', () => {
  it('parses single pages and ranges', () => {
    expect(parseRanges('1-3, 5', 10)).toEqual([0, 1, 2, 4])
  })

  it('treats an open range as "to the end"', () => {
    expect(parseRanges('8-', 10)).toEqual([7, 8, 9])
  })

  it('drops out-of-range and invalid entries', () => {
    expect(parseRanges('0, 99, abc, 2', 5)).toEqual([1])
  })

  it('de-duplicates and sorts', () => {
    expect(parseRanges('3, 1, 3, 1-2', 5)).toEqual([0, 1, 2])
  })

  it('returns nothing for a document without pages', () => {
    expect(parseRanges('1-3', 0)).toEqual([])
  })
})

describe('encoding detection', () => {
  const encode = (text: string) => new TextEncoder().encode(text)

  it('detects plain UTF-8', () => {
    expect(detectEncoding(encode('hello 世界')).encoding).toBe('utf-8')
  })

  it('detects a UTF-8 BOM', () => {
    const bytes = encodeText('hello', 'utf-8', true)
    expect(detectEncoding(bytes).encoding).toBe('utf-8-bom')
  })

  it('detects UTF-16 with BOMs', () => {
    expect(detectEncoding(encodeText('hello', 'utf-16le', true)).encoding).toBe('utf-16le')
    expect(detectEncoding(encodeText('hello', 'utf-16be', true)).encoding).toBe('utf-16be')
  })

  it('reports low confidence for invalid UTF-8', () => {
    const bytes = new Uint8Array([0xc3, 0x28])
    expect(detectEncoding(bytes).confidence).toBeLessThan(0.5)
  })

  it('round-trips UTF-16 text', () => {
    const bytes = encodeText('中文测试', 'utf-16le')
    expect(decodeText(bytes, 'utf-16le')).toBe('中文测试')
  })
})

describe('user agent parsing', () => {
  it('identifies Chrome on Windows', () => {
    const ua = parseUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    )
    expect(ua.browser).toBe('Chrome')
    expect(ua.os).toBe('Windows')
    expect(ua.osVersion).toBe('10 / 11')
    expect(ua.device).toBe('desktop')
    expect(ua.engine).toBe('Blink')
  })

  it('identifies Safari on iOS as mobile', () => {
    const ua = parseUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
    )
    expect(ua.browser).toBe('Safari')
    expect(ua.os).toBe('iOS')
    expect(ua.device).toBe('mobile')
  })

  it('identifies Edge before Chrome', () => {
    const ua = parseUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
    )
    expect(ua.browser).toBe('Edge')
  })

  it('flags bots', () => {
    expect(parseUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)').device).toBe('bot')
  })

    it('treats headless browsers as desktop automation, not bots', () => {
      const ua = parseUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.0.0 Safari/537.36',
      )
      expect(ua.device).toBe('desktop')
      expect(ua.headless).toBe(true)
      expect(ua.browser).toBe('Chrome')
    })
})