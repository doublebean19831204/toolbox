/** Minimal EXIF (TIFF/IFD) reader for JPEG APP1 segments. */

export interface ExifEntry {
  tag: number
  name: string
  value: string
}

const TAG_NAMES: Record<number, string> = {
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x011a: 'XResolution',
  0x011b: 'YResolution',
  0x0128: 'ResolutionUnit',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x829a: 'ExposureTime',
  0x829d: 'FNumber',
  0x8827: 'ISOSpeedRatings',
  0x9003: 'DateTimeOriginal',
  0x920a: 'FocalLength',
  0x9209: 'Flash',
  0xa002: 'PixelXDimension',
  0xa003: 'PixelYDimension',
  0x8825: 'GPSInfoIFDPointer',
  0xa434: 'LensModel',
}

const GPS_TAGS: Record<number, string> = {
  0x0000: 'GPSVersionID',
  0x0001: 'GPSLatitudeRef',
  0x0002: 'GPSLatitude',
  0x0003: 'GPSLongitudeRef',
  0x0004: 'GPSLongitude',
  0x0005: 'GPSAltitudeRef',
  0x0006: 'GPSAltitude',
}

/**
 * Extracts readable EXIF fields from a JPEG. Returns an empty array for formats
 * without an APP1 segment (PNG, WebP) or when the data is malformed, so callers
 * can show a friendly "no EXIF" message instead of an exception.
 */
export function readExif(bytes: Uint8Array): ExifEntry[] {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return []

  let offset = 2
  while (offset < bytes.length - 4) {
    if (bytes[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = bytes[offset + 1]
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
    if (marker === 0xe1) {
      const start = offset + 4
      if (String.fromCharCode(...bytes.subarray(start, start + 4)) === 'Exif') {
        return readTiff(bytes.subarray(start + 6))
      }
    }
    if (marker === 0xda) break
    offset += 2 + length
  }
  return []
}

function readTiff(data: Uint8Array): ExifEntry[] {
  if (data.length < 8) return []
  const little = data[0] === 0x49
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const u16 = (at: number) => view.getUint16(at, little)
  const u32 = (at: number) => view.getUint32(at, little)

  if (u16(2) !== 0x002a) return []

  const entries: ExifEntry[] = []
  const readIfd = (ifdOffset: number, names: Record<number, string>) => {
    if (ifdOffset + 2 > data.length) return
    const count = u16(ifdOffset)
    for (let index = 0; index < count; index += 1) {
      const entry = ifdOffset + 2 + index * 12
      if (entry + 12 > data.length) break
      const tag = u16(entry)
      const type = u16(entry + 2)
      const countValue = u32(entry + 4)
      const valueOffset = entry + 8
      const name = names[tag]
      if (!name) continue
      entries.push({ tag, name, value: readValue(view, data, type, countValue, valueOffset, little) })
    }
  }

  readIfd(u32(4), TAG_NAMES)

  const gpsEntry = entries.find((entry) => entry.tag === 0x8825)
  if (gpsEntry) {
    const gpsOffset = Number.parseInt(gpsEntry.value, 10)
      // The pointer is a raw IFD offset; only follow it when it lands inside the block.
      if (Number.isFinite(gpsOffset) && gpsOffset > 0 && gpsOffset < data.length) {
      readIfd(gpsOffset, GPS_TAGS)
    }
  }

  return entries
}

function readValue(
  view: DataView,
  data: Uint8Array,
  type: number,
  count: number,
  offset: number,
  little: boolean,
): string {
  const size = type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 1
  const total = size * count
  const start = total <= 4 ? offset : view.getUint32(offset, little)

  const readAscii = () => {
    const chars: string[] = []
    for (let index = 0; index < count; index += 1) {
      const byte = data[start + index]
      if (byte === 0 || byte === undefined) break
      chars.push(String.fromCharCode(byte))
    }
    return chars.join('').trim()
  }

  const readRationals = () => {
    const values: string[] = []
    for (let index = 0; index < count; index += 1) {
      const numerator = view.getUint32(start + index * 8, little)
      const denominator = view.getUint32(start + index * 8 + 4, little) || 1
      values.push(`${(numerator / denominator).toFixed(2)}`)
    }
    return values.join(', ')
  }

  switch (type) {
    case 2:
      return readAscii()
    case 3:
      return String(view.getUint16(start, little))
    case 4:
      return String(view.getUint32(start, little))
    case 5:
      return readRationals()
    case 10:
      return readRationals()
    default:
      return `type ${type}`
  }
}