/**
 * Real binary fixtures generated in code, so file-based tools can be tested with
 * genuine PDF/PNG/XLSX/JPEG payloads instead of mocks. Everything is produced by
 * the same libraries the app uses, which keeps the fixtures honest: if a
 * library's output format changed, these tests surface it.
 */

/** Minimal valid 1×1 PNG (8-bit RGBA). */
export const PNG_1PX = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
  0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0a,
  0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
])

/** Builds a real multi-page PDF via pdf-lib (the library the app uses). */
export async function makePdf(pageCount = 3): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let index = 1; index <= pageCount; index += 1) {
    const page = doc.addPage([595, 842])
    page.drawText(`Page ${index}`, { x: 60, y: 760, size: 24, font })
  }
  return doc.save()
}

/** Reads the page count back out of a PDF the tools produced. */
export async function pdfPageCount(bytes: Uint8Array): Promise<number> {
  const { PDFDocument } = await import('pdf-lib')
  const doc = await PDFDocument.load(bytes)
  return doc.getPageCount()
}

/** Builds a real XLSX workbook in memory. */
export async function makeXlsx(rows: Array<Array<string | number>>): Promise<Uint8Array> {
  const mod = await import('exceljs')
  const ExcelJS = (mod as unknown as { default: typeof import('exceljs') }).default ?? mod
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Sheet1')
  for (const row of rows) sheet.addRow(row)
  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer as ArrayBuffer)
}

/** Decodes an XLSX buffer into a plain 2-D array for assertions. */
export async function readXlsx(bytes: Uint8Array): Promise<Array<Array<unknown>>> {
  const mod = await import('exceljs')
  const ExcelJS = (mod as unknown as { default: typeof import('exceljs') }).default ?? mod
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes as unknown as ArrayBuffer)
  const sheet = workbook.worksheets[0]
  const out: Array<Array<unknown>> = []
  sheet.eachRow((row) => {
    const values: unknown[] = []
    row.eachCell({ includeEmpty: true }, (cell) => {
      const value = cell.value
      values.push(
        value && typeof value === 'object' && 'result' in (value as object)
          ? (value as { result: unknown }).result
          : value,
      )
    })
    out.push(values)
  })
  return out
}

/** PNG dimensions read straight from the IHDR chunk. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

/**
 * A JPEG carrying a real APP1/EXIF block with Make + Model tags, so the EXIF
 * reader is exercised against genuine IFD structure rather than a stub.
 */
export function jpegWithExif(make = 'ToolBoxCam', model = 'TB-1'): Uint8Array {
  const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0))
  const entries = [
    { tag: 0x010f, value: make },
    { tag: 0x0110, value: model },
  ]

  const ifdOffset = 8
  const ifdSize = 2 + entries.length * 12 + 4
  const tiff: number[] = [0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]
  tiff.push(entries.length, 0)

  let cursor = ifdOffset + ifdSize
  const dataBytes: number[] = []
  for (const entry of entries) {
    const value = ascii(entry.value)
    tiff.push(entry.tag & 0xff, (entry.tag >> 8) & 0xff)
    tiff.push(2, 0)
    tiff.push(value.length + 1, 0, 0, 0)
    tiff.push(cursor & 0xff, (cursor >> 8) & 0xff, 0, 0)
    dataBytes.push(...value, 0)
    cursor += value.length + 1
  }
  tiff.push(0, 0, 0, 0)
  tiff.push(...dataBytes)

  const app1Payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff] // "Exif\0\0"
  const app1Length = app1Payload.length + 2
  return Uint8Array.from([
    0xff, 0xd8,
    0xff, 0xe1, (app1Length >> 8) & 0xff, app1Length & 0xff, ...app1Payload,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xd9,
  ])
}