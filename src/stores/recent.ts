import { defineStore } from 'pinia'
import { ref } from 'vue'

const KEY = 'tb:recent'

interface RecentEntry {
  id: string
  at: number
}

function read(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RecentEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as RecentEntry).id === 'string' &&
        typeof (item as RecentEntry).at === 'number',
    )
  } catch {
    return []
  }
}

function write(entries: RecentEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries))
  } catch {
    /* ignore */
  }
}

export const useRecentStore = defineStore('recent', () => {
  const entries = ref<RecentEntry[]>([])

  function hydrate() {
    entries.value = read()
  }

  function record(id: string, limit: number) {
    if (limit <= 0) {
      clear()
      return
    }
    const next = [{ id, at: Date.now() }, ...entries.value.filter((entry) => entry.id !== id)]
    entries.value = next.slice(0, limit)
    write(entries.value)
  }

  function clear() {
    entries.value = []
    write(entries.value)
  }

  return { entries, hydrate, record, clear }
})