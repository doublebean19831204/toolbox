/**
 * Shared domain types. Tool metadata lives in `catalog.json` and is enriched at
 * runtime with a lazily-loaded Vue component (see `data/tools.ts`).
 */

export type Locale = 'zh' | 'en'

export type LocalizedString = Record<Locale, string>

export type ToolStatus = 'planned' | 'available' | 'disabled'

export type PrivacyMode = 'local' | 'external-api'

export interface CategoryDefinition {
  id: string
  code: string
  name: LocalizedString
  description: LocalizedString
  keywords: string[]
}

export interface ToolSeo {
  title: LocalizedString
  description: LocalizedString
}

export interface ToolPrivacy {
  mode: PrivacyMode
  description: LocalizedString
}

/** Raw metadata as authored in `catalog.json`. */
export interface ToolMeta {
  id: string
  slug: string
  category: string
  icon: string
  name: LocalizedString
  description: LocalizedString
  keywords: string[]
  status: ToolStatus
  privacy: ToolPrivacy
  seo: ToolSeo
}

/** Metadata plus the lazily resolved component loader. */
export interface ToolDefinition extends ToolMeta {
  /** Resolves the tool component; cached after the first successful import. */
  component: () => Promise<import('vue').Component>
  /** True when the tool is released and has a real implementation. */
  isRenderable: () => boolean
}

/** Props every tool component receives from the tool shell. */
export interface ToolComponentProps {
  locale: Locale
}

/** Structured help content rendered under each tool. */
export interface ToolHelp {
  usage: LocalizedString
  faq: Array<{ question: LocalizedString; answer: LocalizedString }>
  example?: string
}