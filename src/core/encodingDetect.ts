/** Text-file encoding detection and conversion. */

export type TextEncoding = 'utf-8' | 'utf-8-bom' | 'utf-16le' | 'utf-16be'

export interface DetectedEncoding {
  encoding: TextEncoding
  /** 0..1 heuristic confidence; BOM detection is exact. */
  confidence: number
}

/** Detects BOMs first (exact), then falls back to a fatal UTF-8 decode probe. */
export function detectEncoding(bytes: Uint8Array): DetectedEncoding {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { encoding: 'utf-8-bom', confidence: 1 }
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { encoding: 'utf-16le', confidence: 1 }
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { encoding: 'utf-16be', confidence: 1 }
  }

  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return { encoding: 'utf-8', confidence: 0.9 }
  } catch {
    // Not valid UTF-8. We cannot reliably guess GBK/Shift-JIS in-browser, so we
    // report low confidence and let the caller explain the limitation.
    return { encoding: 'utf-8', confidence: 0.2 }
  }
}

const BOM: Record<TextEncoding, number[]> = {
  'utf-8': [],
  'utf-8-bom': [0xef, 0xbb, 0xbf],
  'utf-16le': [0xff, 0xfe],
  'utf-16be': [0xfe, 0xff],
}

export function decodeText(bytes: Uint8Array, encoding: TextEncoding): string {
  const label = encoding === 'utf-16be' ? 'utf-16be' : encoding === 'utf-16le' ? 'utf-16le' : 'utf-8'
  return new TextDecoder(label).decode(bytes)
}

export function encodeText(text: string, encoding: TextEncoding, withBom = false): Uint8Array {
  if (encoding === 'utf-16le' || encoding === 'utf-16be') {
    const buffer = new ArrayBuffer(text.length * 2)
    const view = new DataView(buffer)
    const little = encoding === 'utf-16le'
    for (let index = 0; index < text.length; index += 1) {
      view.setUint16(index * 2, text.charCodeAt(index), little)
    }
    const body = new Uint8Array(buffer)
    const prefix = withBom ? BOM[encoding] : []
    return concat(new Uint8Array(prefix), body)
  }

  const body = new TextEncoder().encode(text)
  const prefix = withBom ? BOM['utf-8-bom'] : []
  return concat(new Uint8Array(prefix), body)
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}