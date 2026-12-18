import type { Locale, ToolDefinition } from '@/types'
import { availableTools } from '@/data/tools'

export interface SearchResult {
  tool: ToolDefinition
  score: number
}

/**
 * Case-insensitive substring scoring over localized names, keywords,
 * categories and slugs. Chinese input works because we match on raw substrings
 * rather than tokenizing on whitespace.
 */
export function searchTools(query: string, locale: Locale, limit = 20): SearchResult[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []

  const results: SearchResult[] = []
  for (const tool of availableTools) {
    let score = 0
    const zhName = tool.name.zh.toLowerCase()
    const enName = tool.name.en.toLowerCase()
    const primary = locale === 'zh' ? zhName : enName
    const secondary = locale === 'zh' ? enName : zhName

    if (primary === needle) score = 100
    else if (primary.startsWith(needle)) score = 80
    else if (primary.includes(needle)) score = 65
    else if (secondary.startsWith(needle)) score = 55
    else if (secondary.includes(needle)) score = 45
    else if (tool.slug.includes(needle)) score = 40
    else if (tool.id.toLowerCase().includes(needle)) score = 35
    else if (tool.keywords.some((keyword) => keyword.toLowerCase().includes(needle))) score = 30
    else if (tool.category.includes(needle)) score = 20
    else if (tool.description[locale].toLowerCase().includes(needle)) score = 10

    if (score > 0) results.push({ tool, score })
  }

  return results.sort((a, b) => b.score - a.score || a.tool.slug.localeCompare(b.tool.slug)).slice(0, limit)
}

/** Keyboard navigation helper shared by the command palette. */
export function nextIndex(current: number, total: number, direction: 1 | -1): number {
  if (total === 0) return 0
  return (current + direction + total) % total
}