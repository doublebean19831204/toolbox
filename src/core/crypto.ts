/** Hash / HMAC / AES helpers built on the Web Crypto API (never uploads keys). */

export type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'

const subtle = (): SubtleCrypto => {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto is unavailable. Use an HTTPS origin.')
  }
  return crypto.subtle
}

export function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function toBase64(buffer: ArrayBufferLike): string {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export async function hashText(algorithm: HashAlgorithm, text: string): Promise<ArrayBuffer> {
  return subtle().digest(algorithm, new TextEncoder().encode(text))
}

export async function hashBytes(algorithm: HashAlgorithm, bytes: Uint8Array): Promise<ArrayBuffer> {
  return subtle().digest(algorithm, bytes as unknown as BufferSource)
}

export const HASH_ALGORITHMS: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

/** SHA-1/MD5-class algorithms are listed only so we can warn about them. */
export const WEAK_ALGORITHMS = new Set<string>(['SHA-1', 'MD5'])

export async function hmac(
  algorithm: HashAlgorithm,
  key: string,
  message: string,
): Promise<{ hex: string; base64: string }> {
  const cryptoKey = await subtle().importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  )
  const signature = await subtle().sign('HMAC', cryptoKey, new TextEncoder().encode(message))
  return { hex: toHex(signature), base64: toBase64(signature) }
}

// ---------- AES-GCM ----------
export interface AesPayload {
  /** Base64 ciphertext, IV prefixed by AES-GCM. */
  ciphertext: string
  iv: string
}

const IV_BYTES = 12

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

export function generateAesKeyBase64(): string {
  return toBase64(randomBytes(32).buffer)
}

async function importAesKey(raw: Uint8Array, usage: KeyUsage[]): Promise<CryptoKey> {
  return subtle().importKey('raw', raw as unknown as BufferSource, { name: 'AES-GCM' }, false, usage)
}

export async function aesEncrypt(
  plaintext: string,
  keyInput: string,
): Promise<{ ciphertext: string; iv: string }> {
  const keyBytes = decodeKey(keyInput)
  const key = await importAesKey(keyBytes, ['encrypt'])
  const iv = randomBytes(IV_BYTES)
  const encrypted = await subtle().encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, new TextEncoder().encode(plaintext))
  return { ciphertext: toBase64(encrypted), iv: toBase64(iv.buffer) }
}

export async function aesDecrypt(ciphertext: string, ivBase64: string, keyInput: string): Promise<string> {
  const keyBytes = decodeKey(keyInput)
  const key = await importAesKey(keyBytes, ['decrypt'])
  const iv = Uint8Array.from(atob(ivBase64), (char) => char.charCodeAt(0))
  const data = Uint8Array.from(atob(ciphertext), (char) => char.charCodeAt(0))
  const decrypted = await subtle().decrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    data as unknown as BufferSource,
  )
  return new TextDecoder().decode(decrypted)
}

/** Accepts base64 or hex key material; rejects unsupported lengths early. */
function decodeKey(input: string): Uint8Array {
  const trimmed = input.trim()
  if (!trimmed) throw new Error('Key is required')

  let bytes: Uint8Array
  if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0 && /^[0-9a-fA-F]{32,128}$/.test(trimmed)) {
    bytes = new Uint8Array(trimmed.match(/.{2}/g)!.map((pair) => Number.parseInt(pair, 16)))
  } else {
    try {
      bytes = Uint8Array.from(atob(trimmed), (char) => char.charCodeAt(0))
    } catch {
      throw new Error('Key must be Base64 or hex encoded')
    }
  }

  if (![16, 24, 32].includes(bytes.length)) {
    throw new Error(`AES key must be 16, 24 or 32 bytes (got ${bytes.length})`)
  }
  return bytes
}

// ---------- Password strength ----------
export interface StrengthResult {
  score: number
  entropy: number
  label: 'very-weak' | 'weak' | 'fair' | 'strong' | 'very-strong'
  warnings: string[]
}

const COMMON_PASSWORDS = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'letmein', 'monkey', 'dragon',
  '111111', 'iloveyou', 'admin', 'welcome', 'sunshine', 'princess', 'football', 'charlie',
])

export function estimateStrength(password: string): StrengthResult {
  const warnings: string[] = []
  if (!password) {
    return { score: 0, entropy: 0, label: 'very-weak', warnings: ['Password is empty'] }
  }

  let pool = 0
  if (/[a-z]/.test(password)) pool += 26
  if (/[A-Z]/.test(password)) pool += 26
  if (/[0-9]/.test(password)) pool += 10
  if (/[^A-Za-z0-9]/.test(password)) pool += 33
  if (/[^\x00-\x7f]/.test(password)) pool += 60

  const unique = new Set(password).size
  const repeats = password.length - unique
  const entropy = Math.max(0, Math.log2(Math.max(pool, 2)) * password.length - repeats * 0.75)

  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    warnings.push('This is one of the most common passwords')
  }
  if (/^(.)\1+$/.test(password)) warnings.push('Repeated single character')
  if (/^\d+$/.test(password)) warnings.push('Digits only')
  if (/^[a-z]+$/.test(password)) warnings.push('Lowercase letters only')
  if (password.length < 8) warnings.push('Shorter than 8 characters')
  if (/(19|20)\d{2}/.test(password)) warnings.push('Contains a year-like number')
  if (/^(qwerty|asdf|zxcv)/i.test(password)) warnings.push('Starts with a keyboard pattern')
  if (/^([A-Z][a-z]+)(\d{1,4})!?$/.test(password)) warnings.push('Word plus digits is easy to guess')

  const penalty = warnings.length * 6
    const isCommon = COMMON_PASSWORDS.has(password.toLowerCase())
    const rawScore = (entropy / 100) * 100 - penalty
    // A known-common password is compromised regardless of its length.
    const score = isCommon ? Math.min(5, Math.max(0, Math.round(rawScore))) : Math.max(0, Math.min(100, Math.round(rawScore)))
  const label =
    score >= 80 ? 'very-strong' : score >= 60 ? 'strong' : score >= 40 ? 'fair' : score >= 20 ? 'weak' : 'very-weak'

  return { score, entropy: Math.round(entropy), label, warnings }
}

// ---------- Masking ----------
export interface MaskOptions {
  phone: boolean
  email: boolean
  idCard: boolean
  maskChar: string
}

const PHONE = /\b(1[3-9]\d)\d{4}(\d{4})\b/g
const EMAIL = /\b([\w.+-]{1,3})[\w.+-]*(@[\w.-]+\.[A-Za-z]{2,})\b/g
const ID_CARD = /\b(\d{4})\d{10}(\d{3}[\dXx])\b/g

export function maskText(text: string, options: MaskOptions): string {
  let out = text
  const char = options.maskChar || '*'
  if (options.phone) out = out.replace(PHONE, (_m, head: string, tail: string) => `${head}${char.repeat(4)}${tail}`)
  if (options.email) out = out.replace(EMAIL, (_m, head: string, tail: string) => `${head}${char.repeat(4)}${tail}`)
  if (options.idCard) out = out.replace(ID_CARD, (_m, head: string, tail: string) => `${head}${char.repeat(10)}${tail}`)
  return out
}