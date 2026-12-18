import { describe, expect, it } from 'vitest'
import {
  estimateStrength,
  generateAesKeyBase64,
  aesDecrypt,
  aesEncrypt,
  hashText,
  hmac,
  maskText,
  toBase64,
  toHex,
  WEAK_ALGORITHMS,
} from '@/core/crypto'
import {
  generatePassword,
  generateRandomString,
  generateUuids,
  hexToRgb,
  isLightColor,
  randomInt,
  randomNumbers,
  rgbToHex,
  rgbToHsl,
} from '@/core/random'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('hash helpers', () => {
  it('produces the known SHA-256 of "abc"', async () => {
    const digest = await hashText('SHA-256', 'abc')
    expect(toHex(digest)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('base64-encodes the digest', async () => {
    const digest = await hashText('SHA-256', 'abc')
    expect(toBase64(digest)).toBe('ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=')
  })

  it('flags weak algorithms', () => {
    expect(WEAK_ALGORITHMS.has('SHA-1')).toBe(true)
    expect(WEAK_ALGORITHMS.has('SHA-256')).toBe(false)
  })
})

describe('HMAC', () => {
  it('matches the RFC 4231 test vector for HMAC-SHA256', async () => {
    const key = 'key'
    const message = 'The quick brown fox jumps over the lazy dog'
    const result = await hmac('SHA-256', key, message)
    expect(result.hex).toBe('f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8')
  })
})

describe('AES-GCM', () => {
  it('round-trips text with a generated key', async () => {
    const key = generateAesKeyBase64()
    const payload = await aesEncrypt('机密数据 secret', key)
    expect(await aesDecrypt(payload.ciphertext, payload.iv, key)).toBe('机密数据 secret')
  })

  it('uses a fresh IV per encryption', async () => {
    const key = generateAesKeyBase64()
    const first = await aesEncrypt('same', key)
    const second = await aesEncrypt('same', key)
    expect(first.iv).not.toBe(second.iv)
    expect(first.ciphertext).not.toBe(second.ciphertext)
  })

  it('fails to decrypt with the wrong key instead of returning garbage', async () => {
    const payload = await aesEncrypt('data', generateAesKeyBase64())
    await expect(aesDecrypt(payload.ciphertext, payload.iv, generateAesKeyBase64())).rejects.toThrow()
  })

  it('rejects keys of an invalid length', async () => {
    await expect(aesEncrypt('x', 'c2hvcnQ=')).rejects.toThrow(/16, 24 or 32 bytes/)
  })
})

describe('password strength', () => {
  it('scores a common password as very weak and warns', () => {
    const result = estimateStrength('password')
    expect(result.label).toBe('very-weak')
    expect(result.warnings.length).toBeGreaterThan(0)
  })

  it('scores a long random password as strong', () => {
    const result = estimateStrength('kR7#vq2$Lm9!Ws4x')
    expect(['strong', 'very-strong']).toContain(result.label)
  })

  it('handles empty input', () => {
    const result = estimateStrength('')
    expect(result.score).toBe(0)
    expect(result.warnings[0]).toMatch(/empty/i)
  })

  it('warns about digits-only passwords', () => {
    expect(estimateStrength('1234567890').warnings).toContain('Digits only')
  })
})

describe('text masking', () => {
  const options = { phone: true, email: true, idCard: true, maskChar: '*' }

  it('masks phone numbers but keeps prefix and suffix', () => {
    expect(maskText('call 13812345678 now', options)).toBe('call 138****5678 now')
  })

  it('masks email local parts', () => {
    expect(maskText('alice@example.com', options)).toBe('ali****@example.com')
  })

  it('masks 18-digit ID numbers', () => {
    expect(maskText('110101199003071234', options)).toBe('1101**********1234')
  })

  it('leaves unrelated text untouched', () => {
    expect(maskText('nothing to hide', options)).toBe('nothing to hide')
  })

  it('honours the selected mask character', () => {
    expect(maskText('13812345678', { ...options, maskChar: '#' })).toBe('138####5678')
  })
})

describe('random generators', () => {
  it('produces UUID v4 values with correct version and variant bits', () => {
    const [uuid] = generateUuids(1)
    expect(uuid).toMatch(UUID_V4)
  })

  it('returns the requested number of unique values', () => {
    const values = randomNumbers(20, 1, 100, false)
    expect(new Set(values).size).toBe(20)
  })

  it('refuses to sample more unique values than the range holds', () => {
    expect(() => randomNumbers(10, 1, 5, false)).toThrow(/cannot produce/)
  })

  it('keeps generated passwords within the requested length', () => {
    const password = generatePassword({
      length: 24,
      lower: true,
      upper: true,
      digits: true,
      symbols: true,
      excludeAmbiguous: true,
    })
    expect(password).toHaveLength(24)
    expect(/[a-z]/.test(password)).toBe(true)
    expect(/[A-Z]/.test(password)).toBe(true)
    expect(/[0-9]/.test(password)).toBe(true)
    expect(/[^A-Za-z0-9]/.test(password)).toBe(true)
  })

  it('rejects an empty character selection', () => {
    expect(() =>
      generatePassword({ length: 8, lower: false, upper: false, digits: false, symbols: false, excludeAmbiguous: false }),
    ).toThrow(/at least one/)
  })

  it('stays inside the inclusive range', () => {
    for (let i = 0; i < 200; i += 1) {
      const value = randomInt(5, 7)
      expect(value).toBeGreaterThanOrEqual(5)
      expect(value).toBeLessThanOrEqual(7)
    }
  })

  it('generates the requested number of strings', () => {
    expect(generateRandomString('abc', 12, 4)).toHaveLength(4)
  })
})

describe('colour helpers', () => {
  it('converts rgb to hex', () => {
    expect(rgbToHex({ r: 57, g: 255, b: 136 })).toBe('#39ff88')
  })

  it('converts rgb to hsl', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 })
  })

  it('parses short and long hex', () => {
    expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 })
    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 })
    expect(hexToRgb('nope')).toBeNull()
  })

  it('detects light colours for readable contrast', () => {
    expect(isLightColor({ r: 255, g: 255, b: 255 })).toBe(true)
    expect(isLightColor({ r: 0, g: 0, b: 0 })).toBe(false)
  })
})