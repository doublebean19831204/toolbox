import { onScopeDispose, ref } from 'vue'

/**
 * Debounce a callback. Tools that transform large inputs use this so typing
 * stays responsive and heavy parsing runs once the user pauses.
 */
export function useDebouncedCallback<T extends (...args: never[]) => void>(callback: T, delay = 180) {
  const pending = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function cancel() {
    if (timer) clearTimeout(timer)
    timer = undefined
    pending.value = false
  }

  function run(...args: Parameters<T>) {
    cancel()
    pending.value = true
    timer = setTimeout(() => {
      pending.value = false
      callback(...args)
    }, delay)
  }

  onScopeDispose(cancel)

  return { run, cancel, pending }
}