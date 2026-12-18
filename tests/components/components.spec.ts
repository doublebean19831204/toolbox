import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import zhCN from '@/i18n/locales/zh-CN'
import enUS from '@/i18n/locales/en-US'
import ToolCard from '@/components/ToolCard.vue'
import CopyButton from '@/components/CopyButton.vue'
import PrivacyNote from '@/components/PrivacyNote.vue'
import { getTool } from '@/data/tools'

function mountWithI18n(component: unknown, props: Record<string, unknown>) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const i18n = createI18n({ legacy: false, locale: 'zh', messages: { zh: zhCN, en: enUS } })
  return mount(component as never, {
    props: props as never,
    global: { plugins: [pinia, i18n], stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
}

describe('ToolCard', () => {
  it('renders the localized name and description', () => {
    const tool = getTool('json-formatter')!
    const wrapper = mountWithI18n(ToolCard, { tool })
    expect(wrapper.text()).toContain('JSON 格式化')
    expect(wrapper.text()).toContain('DEV-001')
  })

  it('shows the planned badge for unreleased tools', () => {
    const tool = getTool('whois-lookup')!
    const wrapper = mountWithI18n(ToolCard, { tool })
    expect(wrapper.classes()).toContain('card--planned')
    expect(wrapper.text()).toContain('规划中')
  })

  it('toggles the favorite state on click', async () => {
    const tool = getTool('base64')!
    const wrapper = mountWithI18n(ToolCard, { tool })
    const button = wrapper.get('.card__fav')
    expect(button.attributes('aria-pressed')).toBe('false')
    await button.trigger('click')
    expect(wrapper.get('.card__fav').attributes('aria-pressed')).toBe('true')
  })
})

describe('PrivacyNote', () => {
  it('reports local processing for local tools', () => {
    const wrapper = mountWithI18n(PrivacyNote, { tool: getTool('json-formatter'), locale: 'zh' })
    expect(wrapper.text()).toContain('本地处理')
    expect(wrapper.text()).toContain('不会上传')
  })

  it('reports network access for API-backed tools', () => {
    const wrapper = mountWithI18n(PrivacyNote, { tool: getTool('ip-lookup'), locale: 'zh' })
    expect(wrapper.text()).toContain('需要网络')
    expect(wrapper.classes()).toContain('privacy--external')
  })
})

describe('CopyButton', () => {
  it('is disabled when there is nothing to copy', () => {
    const wrapper = mountWithI18n(CopyButton, { text: '' })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('labels the button from i18n', () => {
    const wrapper = mountWithI18n(CopyButton, { text: 'abc' })
    expect(wrapper.text()).toContain('复制')
  })
})