import type { Component } from 'vue'

/**
 * Module-level cache of already-imported tool components. Tool pages read from
 * here so a tool is imported exactly once per session.
 */
const cache = new Map<string, Component>()

export function cachedToolComponent(id: string): Component | undefined {
  return cache.get(id)
}

export function cacheToolComponent(id: string, module: { default: Component }): Component {
  const existing = cache.get(id)
  if (existing) return existing
  cache.set(id, module.default)
  return module.default
}