import { describe, expect, it } from 'vitest'
import { categories, availableTools, countByStatus, getCategory, getTool, tools, toolsInCategory } from '@/data/tools'

describe('tool registry', () => {
  it('exposes exactly 60 tools in 8 categories', () => {
    expect(tools).toHaveLength(60)
    expect(categories).toHaveLength(8)
  })

  it('uses unique ids and slugs', () => {
    expect(new Set(tools.map((tool) => tool.id)).size).toBe(60)
    expect(new Set(tools.map((tool) => tool.slug)).size).toBe(60)
  })

  it('resolves tools by slug', () => {
    expect(getTool('json-formatter')?.name.zh).toBe('JSON 格式化')
    expect(getTool('does-not-exist')).toBeUndefined()
  })

  it('keeps categories resolvable and populated', () => {
    for (const category of categories) {
      expect(getCategory(category.id)).toBeDefined()
      expect(toolsInCategory(category.id).length).toBeGreaterThan(0)
    }
  })

  it('scopes tools to their declared category', () => {
    for (const tool of tools) expect(getCategory(tool.category)).toBeDefined()
  })

  it('marks only implemented tools as available', () => {
    expect(availableTools).toHaveLength(58)
    for (const tool of availableTools) expect(tool.isRenderable()).toBe(true)
    for (const tool of tools.filter((item) => item.status === 'planned')) {
      expect(tool.isRenderable()).toBe(false)
      expect(tool.privacy.mode).toBe('external-api')
    }
  })

  it('reports status counts that add up', () => {
    const counts = countByStatus()
    expect(counts.available + counts.planned + counts.disabled).toBe(60)
  })

  it('gives every tool bilingual metadata and unique SEO titles', () => {
    for (const tool of tools) {
      expect(tool.name.zh).toBeTruthy()
      expect(tool.name.en).toBeTruthy()
      expect(tool.seo.title.zh).toContain('ToolBox')
      expect(tool.seo.description.en.length).toBeGreaterThan(10)
    }
    const titles = tools.map((tool) => tool.seo.title.en)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('rejects loading a planned tool instead of silently rendering an empty page', async () => {
    const planned = getTool('whois-lookup')
    expect(planned?.isRenderable()).toBe(false)
    await expect(planned!.component()).rejects.toThrow(/No implementation registered/)
  })
})