/**
 * Network services. Every call is explicit about its provider so the UI can
 * show the data flow, and every failure surfaces as an error — never a
 * fabricated result.
 */

export interface ApiResult<T> {
  ok: boolean
  data?: T
  error?: string
}

const TIMEOUT_MS = 8000

async function request<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  // Each provider dictates its own Accept header: Cloudflare's DoH endpoint
  // returns 400 unless it is `application/dns-json`, so it must not be
  // overridden globally here.
  const headers = new Headers(init?.headers)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, headers })
    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status} ${response.statusText}` }
    }
    return { ok: true, data: (await response.json()) as T }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, error: 'Request timed out after 8s' }
    }
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  } finally {
    clearTimeout(timer)
  }
}

// ---------- IP ----------
export interface IpInfo {
  ip: string
  city?: string
  region?: string
  country?: string
  countryCode?: string
  org?: string
  asn?: string
  timezone?: string
  latitude?: number
  longitude?: number
}

/** ipwho.is is keyless, CORS-enabled and returns ASN data. */
export const IP_PROVIDER = 'https://ipwho.is/'

export async function lookupIp(ip?: string): Promise<ApiResult<IpInfo>> {
  const target = ip?.trim() ? encodeURIComponent(ip.trim()) : ''
  const result = await request<Record<string, unknown>>(`${IP_PROVIDER}${target}`)

  if (!result.ok) return { ok: false, error: result.error }
  const payload = result.data ?? {}
  if (payload.success === false) {
    return { ok: false, error: String(payload.message ?? 'Lookup failed') }
  }

  const connection = (payload.connection ?? {}) as Record<string, unknown>
  return {
    ok: true,
    data: {
      ip: String(payload.ip ?? ip ?? ''),
      city: payload.city as string | undefined,
      region: payload.region as string | undefined,
      country: payload.country as string | undefined,
      countryCode: payload.country_code as string | undefined,
      org: connection.isp as string | undefined,
      asn: connection.asn ? `AS${String(connection.asn)}` : undefined,
      timezone: (payload.timezone as Record<string, unknown> | undefined)?.id as string | undefined,
      latitude: payload.latitude as number | undefined,
      longitude: payload.longitude as number | undefined,
    },
  }
}

// ---------- DNS ----------
export type DnsRecordType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'NS' | 'CNAME' | 'SOA'

export interface DnsAnswer {
  name: string
  type: number
  TTL: number
  data: string
}

const DNS_TYPE_NAMES: Record<number, string> = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  6: 'SOA',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
}

/** Cloudflare DNS-over-HTTPS: JSON, CORS enabled, no key required. */
export const DNS_PROVIDER = 'https://cloudflare-dns.com/dns-query'

export async function resolveDns(name: string, type: DnsRecordType): Promise<ApiResult<DnsAnswer[]>> {
  const url = `${DNS_PROVIDER}?name=${encodeURIComponent(name)}&type=${type}`
  // Cloudflare rejects `application/json` with HTTP 400; the DoH JSON media type
  // is required. Sending it also enables CORS for cross-origin browser fetches.
  const result = await request<{ Status: number; Answer?: DnsAnswer[] }>(url, {
    headers: { Accept: 'application/dns-json' },
  })

  if (!result.ok) return { ok: false, error: result.error }
  if (result.data?.Status !== 0) {
    return { ok: false, error: `DNS status ${result.data?.Status ?? 'unknown'} (0 = NOERROR)` }
  }
  return { ok: true, data: result.data?.Answer ?? [] }
}

export function dnsTypeName(type: number): string {
  return DNS_TYPE_NAMES[type] ?? `TYPE${type}`
}

// ---------- HTTP ----------
export interface HttpProbe {
  url: string
  ok: boolean
  status?: number
  statusText?: string
  elapsedMs: number
  /** Opaque responses mean CORS hid the status; we say so instead of guessing. */
  opaque: boolean
  /** Set when the request never completed (DNS failure, offline, TLS error). */
  failed?: boolean
}

export async function probeHttp(url: string): Promise<HttpProbe> {
  const started = performance.now()

  try {
    const response = await fetch(url, { method: 'GET', mode: 'cors', redirect: 'follow', cache: 'no-store' })
    return {
      url: response.url || url,
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      elapsedMs: Math.round(performance.now() - started),
      opaque: false,
    }
  } catch (error) {
    // A CORS failure and a network failure are indistinguishable from JS, so
    // fall back to a no-cors probe to at least distinguish "reachable".
    try {
      const startedFallback = performance.now()
      const response = await fetch(url, { method: 'GET', mode: 'no-cors', cache: 'no-store' })
      return {
        url,
        ok: response.type !== 'opaque' ? response.ok : true,
        status: response.type === 'opaque' ? undefined : response.status,
        statusText: response.type === 'opaque' ? undefined : response.statusText,
        elapsedMs: Math.round(performance.now() - startedFallback),
        opaque: response.type === 'opaque',
      }
    } catch {
      return {
        url,
        ok: false,
        elapsedMs: Math.round(performance.now() - started),
        opaque: false,
            failed: true,
        statusText: error instanceof Error ? error.message : String(error),
      }
    }
  }
}

export interface RedirectHop {
  url: string
  status?: number
  note?: string
}

/**
 * Browsers cannot expose a redirect chain: `fetch` follows it silently and
 * `response.redirected` only tells us whether one happened. We therefore report
 * the final URL and say explicitly that intermediate hops are hidden.
 */
export async function traceRedirects(url: string): Promise<{ hops: RedirectHop[]; limited: boolean }> {
  const probe = await probeHttp(url)
  const hops: RedirectHop[] = [{ url, status: probe.status, note: probe.opaque ? 'opaque response' : undefined }]
  if (probe.url !== url) {
    hops.push({ url: probe.url, status: probe.status, note: 'final URL' })
  }
  if (probe.opaque) {
    hops.push({ url, note: 'CORS prevented reading the status or final URL' })
  }
  return { hops, limited: true }
}