import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const KEY = 'tb:favorites'

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    // Corrupt payload — fall back to an empty set instead of failing the app.
    return []
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    /* ignore quota / disabled storage */
  }
}

export const useFavoritesStore = defineStore('favorites', () => {
  const ids = ref<string[]>([])

  function hydrate() {
    ids.value = read()
  }

  const has = computed(() => (id: string) => ids.value.includes(id))

  function toggle(id: string) {
    ids.value = ids.value.includes(id) ? ids.value.filter((item) => item !== id) : [...ids.value, id]
    write(ids.value)
  }

  function clear() {
    ids.value = []
    write(ids.value)
  }

  return { ids, has, hydrate, toggle, clear }
})