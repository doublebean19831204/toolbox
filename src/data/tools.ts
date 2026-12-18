import catalog from './catalog.json'
import { cacheToolComponent, cachedToolComponent } from './toolComponents'
import type { CategoryDefinition, ToolDefinition, ToolMeta, ToolStatus } from '@/types'

type Loader = () => Promise<{ default: import('vue').Component }>

const meta = catalog as unknown as {
  version: number
  categories: CategoryDefinition[]
  tools: ToolMeta[]
}

export const categories: CategoryDefinition[] = meta.categories

/**
 * Explicit component map. Every tool must be registered here, which keeps Vite
 * code-splitting each tool into its own chunk and lets `validate-tools` prove
 * that no tool is referenced without an implementation.
 */
const loaders: Record<string, Loader> = {
  'DEV-001': () => import('@/tools/developer/JsonFormatter.vue'),
  'DEV-002': () => import('@/tools/developer/XmlFormatter.vue'),
  'DEV-003': () => import('@/tools/developer/YamlFormatter.vue'),
  'DEV-004': () => import('@/tools/developer/SqlFormatter.vue'),
  'DEV-005': () => import('@/tools/developer/HtmlFormatter.vue'),
  'DEV-006': () => import('@/tools/developer/CssFormatter.vue'),
  'DEV-007': () => import('@/tools/developer/JsMinifier.vue'),
  'DEV-008': () => import('@/tools/developer/Base64Tool.vue'),
  'DEV-009': () => import('@/tools/developer/UrlEncoder.vue'),
  'DEV-010': () => import('@/tools/developer/UnicodeConverter.vue'),
  'DEV-011': () => import('@/tools/developer/JwtDecoder.vue'),
  'DEV-012': () => import('@/tools/developer/RegexTester.vue'),

  'TXT-001': () => import('@/tools/text/DuplicateLineRemover.vue'),
  'TXT-002': () => import('@/tools/text/TextSorter.vue'),
  'TXT-003': () => import('@/tools/text/FindReplace.vue'),
  'TXT-004': () => import('@/tools/text/EmptyLineRemover.vue'),
  'TXT-005': () => import('@/tools/text/TextCounter.vue'),
  'TXT-006': () => import('@/tools/text/TextDiff.vue'),
  'TXT-007': () => import('@/tools/text/CaseConverter.vue'),
  'TXT-008': () => import('@/tools/text/PunctuationConverter.vue'),
  'TXT-009': () => import('@/tools/text/TextJoinerSplitter.vue'),

  'FILE-001': () => import('@/tools/files/PdfMerge.vue'),
  'FILE-002': () => import('@/tools/files/PdfSplit.vue'),
  'FILE-003': () => import('@/tools/files/PdfToImage.vue'),
  'FILE-004': () => import('@/tools/files/ImageToPdf.vue'),
  'FILE-005': () => import('@/tools/files/CsvExcelConverter.vue'),
  'FILE-006': () => import('@/tools/files/FileHash.vue'),
  'FILE-007': () => import('@/tools/files/FileInfo.vue'),
  'FILE-008': () => import('@/tools/files/FileEncodingConverter.vue'),

  'IMG-001': () => import('@/tools/images/ImageCompressor.vue'),
  'IMG-002': () => import('@/tools/images/ImageCropper.vue'),
  'IMG-003': () => import('@/tools/images/ImageResizer.vue'),
  'IMG-004': () => import('@/tools/images/ImageConverter.vue'),
  'IMG-005': () => import('@/tools/images/ImageBase64.vue'),
  'IMG-006': () => import('@/tools/images/ExifViewer.vue'),
  'IMG-007': () => import('@/tools/images/ColorExtractor.vue'),

  'NET-001': () => import('@/tools/network/IpLookup.vue'),
  'NET-002': () => import('@/tools/network/DnsLookup.vue'),
  'NET-004': () => import('@/tools/network/HttpStatusChecker.vue'),
  'NET-005': () => import('@/tools/network/RedirectChecker.vue'),
  'NET-006': () => import('@/tools/network/UserAgentParser.vue'),

  'CALC-001': () => import('@/tools/calculator/ScientificCalculator.vue'),
  'CALC-002': () => import('@/tools/calculator/DateCalculator.vue'),
  'CALC-003': () => import('@/tools/calculator/TimestampConverter.vue'),
  'CALC-004': () => import('@/tools/calculator/UnitConverter.vue'),
  'CALC-005': () => import('@/tools/calculator/NumberBaseConverter.vue'),
  'CALC-006': () => import('@/tools/calculator/FileSizeConverter.vue'),

  'GEN-001': () => import('@/tools/generator/PasswordGenerator.vue'),
  'GEN-002': () => import('@/tools/generator/UuidGenerator.vue'),
  'GEN-003': () => import('@/tools/generator/RandomNumber.vue'),
  'GEN-004': () => import('@/tools/generator/RandomString.vue'),
  'GEN-005': () => import('@/tools/generator/QrCodeGenerator.vue'),
  'GEN-006': () => import('@/tools/generator/RandomColor.vue'),

  'SEC-001': () => import('@/tools/security/HashGenerator.vue'),
  'SEC-002': () => import('@/tools/security/HmacGenerator.vue'),
  'SEC-003': () => import('@/tools/security/AesTool.vue'),
  'SEC-004': () => import('@/tools/security/PasswordStrength.vue'),
  'SEC-005': () => import('@/tools/security/TextMasking.vue'),
}

export const tools: ToolDefinition[] = meta.tools.map((tool) => {
  const loader = loaders[tool.id]
  return {
    ...tool,
    isRenderable: () => tool.status === 'available' && Boolean(loader),
    async component() {
      const cached = cachedToolComponent(tool.id)
      if (cached) return cached
      if (!loader) throw new Error(`No implementation registered for ${tool.id}`)
          // Single import per tool per session; the guard in main.ts awaits this so
          // pre-rendered HTML already contains the real tool markup.
      return cacheToolComponent(tool.id, await loader())
    },
  }
})

export const toolsById = new Map(tools.map((tool) => [tool.id, tool]))
export const toolsBySlug = new Map(tools.map((tool) => [tool.slug, tool]))

/** Only `available` tools are searchable and indexable. */
export const availableTools = tools.filter((tool) => tool.status === 'available')

export function getTool(slug: string): ToolDefinition | undefined {
  return toolsBySlug.get(slug)
}

export function getCategory(id: string): CategoryDefinition | undefined {
  return categories.find((category) => category.id === id)
}

export function toolsInCategory(id: string): ToolDefinition[] {
  return tools.filter((tool) => tool.category === id)
}

export function countByStatus(): Record<ToolStatus, number> {
  const counts: Record<ToolStatus, number> = { planned: 0, available: 0, disabled: 0 }
  for (const tool of tools) counts[tool.status] += 1
  return counts
}