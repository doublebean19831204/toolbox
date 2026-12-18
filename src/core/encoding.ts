/** Encoding helpers: Base64, URL, Unicode. All UTF-8 safe. */

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value.replace(/\s+/g, ''))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function encodeTextToBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
}

export function decodeBase64ToText(value: string): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(base64ToBytes(value))
}

export function isLikelyBase64(value: string): boolean {
  const compact = value.replace(/\s+/g, '')
  return compact.length > 0 && compact.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact)
}

// ---------- URL ----------
export function encodeUrlComponent(value: string): string {
  return encodeURIComponent(value)
}

export function decodeUrlComponent(value: string): string {
  return decodeURIComponent(value.replace(/\+/g, ' '))
}

export function encodeUrlFull(value: string): string {
  return encodeURI(value)
}

/** Parse a query string into ordered pairs without dropping duplicate keys. */
export function parseQuery(value: string): Array<[string, string]> {
  const clean = value.replace(/^\?/, '')
  if (!clean) return []
  return clean.split('&').map((pair) => {
    const [rawKey = '', rawValue = ''] = pair.split('=')
    try {
      return [decodeUrlComponent(rawKey), decodeUrlComponent(rawValue)] as [string, string]
    } catch {
      return [rawKey, rawValue] as [string, string]
    }
  })
}

export function stringifyQuery(pairs: Array<[string, string]>): string {
  return pairs.map(([key, value]) => `${encodeUrlComponent(key)}=${encodeUrlComponent(value)}`).join('&')
}

// ---------- Unicode ----------
export type UnicodeFormat = 'js' | 'html' | 'css' | 'python'

export function textToUnicode(text: string, format: UnicodeFormat = 'js'): string {
  return [...text]
    .map((char) => {
      const code = char.codePointAt(0) ?? 0
      if (code < 128) return char
      const hex = code.toString(16).toUpperCase().padStart(4, '0')
      switch (format) {
        case 'html':
          return `&#x${hex};`
        case 'css':
          return `\\${hex} `
        case 'python':
          // Python's \uXXXX cannot express astral planes; use the braced form.
          return code > 0xffff ? `\\u{${hex}}` : `\\u${hex}`
        default:
          return code > 0xffff ? `\\u{${hex}}` : `\\u${hex}`
      }
    })
    .join('')
}

export function unicodeToText(value: string): string {
  return value
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_m, hex: string) => safeFromCodePoint(Number.parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex: string) => safeFromCodePoint(Number.parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_m, hex: string) => safeFromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => safeFromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => safeFromCodePoint(Number.parseInt(dec, 10)))
    .replace(/\\[0-9a-fA-F]{1,6}\s?/g, (match) => safeFromCodePoint(Number.parseInt(match.slice(1).trim(), 16)))
}

function safeFromCodePoint(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return '\ufffd'
  try {
    return String.fromCodePoint(code)
  } catch {
    return '\ufffd'
  }
}

// ---------- JWT ----------
export interface JwtParts {
  header: unknown
  payload: unknown
  signature: string
}

export function decodeJwt(token: string): JwtParts {
  const parts = token.trim().split('.')
  if (parts.length < 2) throw new Error('JWT must contain at least header and payload segments')

  const decode = (segment: string): unknown => {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    return JSON.parse(decodeBase64ToText(padded)) as unknown
  }

  return { header: decode(parts[0]), payload: decode(parts[1]), signature: parts[2] ?? '' }
}

export interface JwtClaimHint {
  key: string
  label: string
  value: string
  expired?: boolean
}

const TIME_CLAIMS: Record<string, string> = {
  exp: 'Expires at',
  iat: 'Issued at',
  nbf: 'Not before',
  auth_time: 'Authenticated at',
}

export function describeJwtClaims(payload: unknown): JwtClaimHint[] {
  if (typeof payload !== 'object' || payload === null) return []
  const record = payload as Record<string, unknown>
  const hints: JwtClaimHint[] = []

  for (const [key, raw] of Object.entries(record)) {
    const seconds = typeof raw === 'number' ? raw : Number.NaN
    if (TIME_CLAIMS[key] && Number.isFinite(seconds)) {
      const date = new Date(seconds * 1000)
      hints.push({
        key,
        label: TIME_CLAIMS[key],
        value: `${date.toISOString()} (${date.toLocaleString()})`,
        expired: key === 'exp' ? date.getTime() < Date.now() : undefined,
      })
    }
  }
  return hints
}