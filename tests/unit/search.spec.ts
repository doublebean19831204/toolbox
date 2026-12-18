import { describe, expect, it } from 'vitest'
import { nextIndex, searchTools } from '@/utils/search'

describe('searchTools', () => {
  it('finds a tool by its Chinese name', () => {
    const [first] = searchTools('JSON', 'zh')
    expect(first.tool.slug).toBe('json-formatter')
  })

  it('finds a tool by its English name', () => {
    const [first] = searchTools('base64', 'en')
    expect(first.tool.slug).toBe('base64')
  })

  it('matches keywords and slugs', () => {
    expect(searchTools('uuid', 'en').map((hit) => hit.tool.slug)).toContain('uuid-generator')
    expect(searchTools('compress', 'en').length).toBeGreaterThan(0)
  })

  it('returns nothing for an empty or unmatched query', () => {
    expect(searchTools('', 'en')).toEqual([])
    expect(searchTools('   ', 'en')).toEqual([])
    expect(searchTools('zzzzzz-not-a-tool', 'en')).toEqual([])
  })

  it('never returns planned tools', () => {
    const hits = searchTools('whois', 'en')
    expect(hits).toEqual([])
  })

  it('ranks exact names above description matches', () => {
    const results = searchTools('json', 'en')
    expect(results[0].tool.slug).toBe('json-formatter')
    for (let i = 1; i < results.length; i += 1) {
      expect(results[i - 1].score).toBeGreaterThanOrEqual(results[i].score)
    }
  })

  it('respects the result limit', () => {
    expect(searchTools('a', 'en', 3).length).toBeLessThanOrEqual(3)
  })
})

describe('nextIndex', () => {
  it('wraps in both directions', () => {
    expect(nextIndex(0, 3, 1)).toBe(1)
    expect(nextIndex(2, 3, 1)).toBe(0)
    expect(nextIndex(0, 3, -1)).toBe(2)
  })

  it('stays at zero for an empty list', () => {
    expect(nextIndex(0, 0, 1)).toBe(0)
  })
})