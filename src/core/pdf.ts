/** PDF page-range parsing shared by the split tool and its unit tests. */

/**
 * Parses ranges such as `"1-3, 5, 8-"` into zero-based page indices.
 * Invalid or out-of-range pages are dropped rather than throwing, so a user
 * typing a partial range never sees a hard error.
 */
export function parseRanges(spec: string, total: number): number[] {
  if (total <= 0) return []
  const indices: number[] = []

  for (const part of spec.split(',').map((value) => value.trim()).filter(Boolean)) {
    const range = /^(\d+)?\s*-\s*(\d+)?$/.exec(part)
    if (range) {
      const start = range[1] ? Number(range[1]) : 1
      const end = range[2] ? Number(range[2]) : total
      const from = Math.max(1, Math.min(start, end))
      const to = Math.min(total, Math.max(start, end))
      for (let page = from; page <= to; page += 1) indices.push(page - 1)
      continue
    }
    if (/^\d+$/.test(part)) {
      const page = Number(part)
      if (page >= 1 && page <= total) indices.push(page - 1)
    }
  }

  return [...new Set(indices)].sort((a, b) => a - b)
}