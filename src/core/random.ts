/** Deterministic generators backed by `crypto.getRandomValues`. */

function randomUint32(): number {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0]
}

/** Uniform integer in [min, max] using rejection sampling (no modulo bias). */
export function randomInt(min: number, max: number): number {
  if (!Number.isFinite(min) || !Number.isFinite(max)) throw new Error('Bounds must be finite numbers')
  if (min > max) [min, max] = [max, min]
  const low = Math.ceil(min)
  const high = Math.floor(max)
  const range = high - low + 1
  if (range <= 0) throw new Error('Range is too large')
  if (range > 0xffffffff) throw new Error('Range must be within 2^32')

  const limit = Math.floor(0x100000000 / range) * range
  let value = randomUint32()
  while (value >= limit) value = randomUint32()
  return low + (value % range)
}

export function pick<T>(items: readonly T[]): T {
  if (!items.length) throw new Error('Cannot pick from an empty list')
  return items[randomInt(0, items.length - 1)]
}

export interface PasswordOptions {
  length: number
  lower: boolean
  upper: boolean
  digits: boolean
  symbols: boolean
  excludeAmbiguous: boolean
}

const AMBIGUOUS = new Set(['l', 'I', '0', 'O', '1', 'o', '|', '`', "'", '"'])

export function generatePassword(options: PasswordOptions): string {
  const pools: string[] = []
  const lower = 'abcdefghijklmnopqrstuvwxyz'
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const digits = '0123456789'
  const symbols = '!@#$%^&*()-_=+[]{};:,.?/'

  const filter = (value: string) =>
    options.excludeAmbiguous ? [...value].filter((char) => !AMBIGUOUS.has(char)).join('') : value

  if (options.lower) pools.push(filter(lower))
  if (options.upper) pools.push(filter(upper))
  if (options.digits) pools.push(filter(digits))
  if (options.symbols) pools.push(filter(symbols))
  if (!pools.length) throw new Error('Select at least one character set')

  const length = Math.max(1, Math.min(256, Math.floor(options.length)))
  const all = pools.join('')
  const chars: string[] = pools.map((pool) => pick([...pool]))

  while (chars.length < length) chars.push(pick([...all]))

  // Fisher–Yates with a CSPRNG so the guaranteed characters aren't always first.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

export function generateUuidV4(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function generateUuids(count: number): string[] {
  const total = Math.max(1, Math.min(1000, Math.floor(count)))
  return Array.from({ length: total }, generateUuidV4)
}

export function randomNumbers(count: number, min: number, max: number, allowDuplicates: boolean): number[] {
  const total = Math.max(1, Math.min(1000, Math.floor(count)))
  if (allowDuplicates) return Array.from({ length: total }, () => randomInt(min, max))

  const span = Math.floor(max) - Math.ceil(min) + 1
  if (span < total) throw new Error(`Range of ${span} cannot produce ${total} unique values`)

  const seen = new Set<number>()
  const out: number[] = []
  while (out.length < total) {
    const value = randomInt(min, max)
    if (seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

export function generateRandomString(charset: string, length: number, count = 1): string[] {
  if (!charset) throw new Error('Charset is empty')
  const characters = [...charset]
  const size = Math.max(1, Math.min(4096, Math.floor(length)))
  const total = Math.max(1, Math.min(500, Math.floor(count)))
  return Array.from({ length: total }, () =>
    Array.from({ length: size }, () => pick(characters)).join(''),
  )
}

export interface RgbColor {
  r: number
  g: number
  b: number
}

export function randomColor(): RgbColor {
  return { r: randomInt(0, 255), g: randomInt(0, 255), b: randomInt(0, 255) }
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

export function rgbToHsl({ r, g, b }: RgbColor): { h: number; s: number; l: number } {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const l = (max + min) / 2

  let h = 0
  let s = 0
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === rn) h = ((gn - bn) / delta) % 6
    else if (max === gn) h = (bn - rn) / delta + 2
    else h = (rn - gn) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.replace('#', '').trim()
  const normalized =
    clean.length === 3 ? clean.split('').map((char) => char + char).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  }
}

/** Relative luminance per WCAG, used to pick readable text colors. */
export function isLightColor({ r, g, b }: RgbColor): boolean {
  const channel = (value: number) => {
    const s = value / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  return luminance > 0.5
}