/** User-agent parsing without a dependency. Best-effort, never throws. */

export interface UaInfo {
  browser: string
  browserVersion: string
  engine: string
  os: string
  osVersion: string
  device: 'desktop' | 'mobile' | 'tablet' | 'bot' | 'unknown'
  /** Headless browsers report "HeadlessChrome"; they are not devices or bots. */
  headless: boolean
  raw: string
}

interface Matcher {
  label: string
  test: RegExp
  version: RegExp
}

const BROWSERS: Matcher[] = [
  { label: 'Edge', test: /Edg(?:e|A|iOS)?\//, version: /Edg(?:e|A|iOS)?\/([\d.]+)/ },
  { label: 'Opera', test: /OPR\/|Opera/, version: /(?:OPR|Opera)\/([\d.]+)/ },
  { label: 'Samsung Internet', test: /SamsungBrowser/, version: /SamsungBrowser\/([\d.]+)/ },
  { label: 'Firefox', test: /Firefox\/|FxiOS/, version: /(?:Firefox|FxiOS)\/([\d.]+)/ },
  { label: 'Chrome', test: /Chrome\/|CriOS/, version: /(?:Chrome|CriOS)\/([\d.]+)/ },
  { label: 'Safari', test: /Safari\//, version: /Version\/([\d.]+)/ },
]

const SYSTEMS: Matcher[] = [
  // iOS UAs contain "like Mac OS X", so iOS must be tested before macOS.
  { label: 'iOS', test: /iPhone|iPad|iPod/, version: /OS ([\d_]+)/ },
  { label: 'Windows', test: /Windows NT/, version: /Windows NT ([\d.]+)/ },
  { label: 'macOS', test: /Mac OS X/, version: /Mac OS X ([\d_.]+)/ },
  { label: 'Android', test: /Android/, version: /Android ([\d.]+)/ },
  { label: 'Linux', test: /Linux/, version: /Linux/ },
]

const WINDOWS_NAMES: Record<string, string> = {
  '10.0': '10 / 11',
  '6.3': '8.1',
  '6.2': '8',
  '6.1': '7',
}

export function parseUserAgent(ua: string): UaInfo {
  const browser = BROWSERS.find((matcher) => matcher.test.test(ua))
  const system = SYSTEMS.find((matcher) => matcher.test.test(ua))

  // Automated tests and CI run in headless Chrome/Firefox, whose UA contains
  // "HeadlessChrome". Treat that as a browser flag, not a bot, otherwise every
  // automated check reports the device as a bot.
  const headless = /HeadlessChrome|HeadlessEdg/i.test(ua)

  let device: UaInfo['device'] = 'desktop'
  if (headless) device = 'desktop'
  else if (/bot|crawler|spider|curl|wget|python-requests|slurp|bingpreview/i.test(ua)) device = 'bot'
  else if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) device = 'tablet'
  else if (/Mobi|iPhone|Android.*Mobile/i.test(ua)) device = 'mobile'

  let osVersion = ''
  if (system?.version) {
    const match = system.version.exec(ua)
    osVersion = (match?.[1] ?? '').replace(/_/g, '.')
  }
  if (system?.label === 'Windows' && osVersion) {
    osVersion = WINDOWS_NAMES[osVersion] ?? osVersion
  }

  const engine = /Gecko\/|Firefox/.test(ua)
    ? 'Gecko'
    : /AppleWebKit/.test(ua)
      ? /Chrome|Edg|OPR/.test(ua)
        ? 'Blink'
        : 'WebKit'
      : 'unknown'

  return {
    browser: browser?.label ?? 'Unknown',
    browserVersion: (browser?.version.exec(ua)?.[1] ?? '').split('.')[0],
    engine,
    os: system?.label ?? 'Unknown',
    osVersion,
    device,
      headless,
    raw: ua,
  }
}