import { onScopeDispose, ref, watch, type Ref } from 'vue'

/**
 * Copy-to-clipboard with a transient "copied" flag for button feedback.
 * Falls back to a hidden textarea because `navigator.clipboard` requires a
 * secure context (GitHub Pages is HTTPS, but local `http://` previews are not).
 */
export function useCopy(feedbackMs = 1400) {
  const copied = ref(false)
  const failed = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string): Promise<boolean> {
    const ok = await writeClipboard(text)
    copied.value = ok
    failed.value = !ok
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      copied.value = false
      failed.value = false
    }, feedbackMs)
    return ok
  }

  return { copied, failed, copy }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

/** Trigger a browser download for an in-memory Blob. */
export function useDownload() {
  function download(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.rel = 'noopener'
    document.body.appendChild(link)
    link.click()
    link.remove()
    // Revoke on the next tick so Safari has time to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  return { download }
}

/** Debounce a ref: `value` mirrors the source after `delay` ms of quiet. */
export function useDebouncedRef<T>(source: Ref<T>, delay = 160) {
  const value = ref(source.value) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(source, (next) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      value.value = next
    }, delay)
  })

  onScopeDispose(() => {
    if (timer) clearTimeout(timer)
  })

  return value
}