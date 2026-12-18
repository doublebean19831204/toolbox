/** Dominant-colour extraction via fixed-width bucketing (no canvas histogram libs). */

export interface PaletteColor {
  hex: string
  rgb: { r: number; g: number; b: number }
  count: number
}

/**
 * Buckets pixels into a coarse RGB grid and returns the most frequent buckets.
 * Averaging inside each bucket keeps colours natural instead of snapping to the
 * grid corners.
 */
export function extractPalette(data: Uint8ClampedArray, size = 5, bucketBits = 4): PaletteColor[] {
  const shift = 8 - bucketBits
  const buckets = new Map<number, { r: number; g: number; b: number; count: number }>()

  // Sample at most ~40k pixels so large photos stay responsive.
  const pixelCount = data.length / 4
  const step = Math.max(1, Math.floor(pixelCount / 40000))

  for (let index = 0; index < pixelCount; index += step) {
    const offset = index * 4
    const alpha = data[offset + 3]
    if (alpha < 128) continue

    const r = data[offset]
    const g = data[offset + 1]
    const b = data[offset + 2]
    const key = ((r >> shift) << (bucketBits * 2)) | ((g >> shift) << bucketBits) | (b >> shift)
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.r += r
      bucket.g += g
      bucket.b += b
      bucket.count += 1
    } else {
      buckets.set(key, { r, g, b, count: 1 })
    }
  }

  return [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, size)
    .map((bucket) => {
      const r = Math.round(bucket.r / bucket.count)
      const g = Math.round(bucket.g / bucket.count)
      const b = Math.round(bucket.b / bucket.count)
      return {
        hex: `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`,
        rgb: { r, g, b },
        count: bucket.count,
      }
    })
}