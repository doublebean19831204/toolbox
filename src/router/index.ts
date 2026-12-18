import { type RouteRecordRaw } from 'vue-router'
import { categories } from '@/data/tools'
import type { Locale } from '@/types'
import { allStaticPaths } from './staticPaths'

export { allStaticPaths }

const categoryPattern = categories.map((category) => category.id).join('|')

/**
 * Router history base. `vite-ssg` creates the history itself via
 * `createWebHistory(routerOptions.base)`, so the base MUST be passed here — not
 * to `createWebHistory` directly. Without it a GitHub Pages project site
 * (`/toolbox/`) fails to match `/toolbox/zh/`, falls through to the root
 * redirect, and loses the visitor's language (observed: `/toolbox/zh/` → `/en/`).
 */
const HISTORY_BASE = import.meta.env.BASE_URL

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: () => `/${defaultLocale()}/` },
  {
    path: '/:lang(zh|en)',
    component: () => import('@/layouts/DefaultLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      { path: 'tools', name: 'tools', component: () => import('@/views/ToolsView.vue') },
      {
        path: `tools/:category(${categoryPattern})`,
        name: 'category',
        component: () => import('@/views/CategoryView.vue'),
      },
      { path: 'tools/:slug', name: 'tool', component: () => import('@/views/ToolView.vue') },
      { path: 'favorites', name: 'favorites', component: () => import('@/views/FavoritesView.vue') },
      { path: 'recent', name: 'recent', component: () => import('@/views/RecentView.vue') },
      { path: 'about', name: 'about', component: () => import('@/views/AboutView.vue') },
      { path: 'privacy', name: 'privacy', component: () => import('@/views/PrivacyView.vue') },
      { path: 'terms', name: 'terms', component: () => import('@/views/TermsView.vue') },
      { path: 'settings', name: 'settings', component: () => import('@/views/SettingsView.vue') },
      { path: ':pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: () => `/${defaultLocale()}/` },
]

export function defaultLocale(): Locale {
  if (typeof navigator === 'undefined') return 'zh'
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/** Options handed to `ViteSSG`, which creates the history from `base`. */
export const routerOptions = {
  routes,
  // Passed through to `createWebHistory(base)` / `createMemoryHistory(base)`.
  base: HISTORY_BASE,
  scrollBehavior(to: { hash: string }, _from: unknown, saved: unknown) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, behavior: 'smooth' as const }
    return { top: 0 }
  },
}