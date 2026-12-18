// Rewrites visual-regression baselines for the CURRENT platform.
//
// Baselines are platform-specific (font metrics shift full-page height by ~1px
// and pixel content by 3-4%), so they are regenerated per platform rather than
// shared. This script sets VISUAL_UPDATE so the spec's baseline guard writes
// instead of skipping, then runs Playwright with --update-snapshots.
//
// Usage: npm run test:visual:update
// Review the diff before committing: `git diff --stat tests/visual/__screenshots__`

import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')

if (!existsSync(join(dist, 'zh/index.html'))) {
  console.error('dist/ is missing — run `npm run build` first')
  process.exit(1)
}

console.log(`Updating baselines for platform: ${process.platform}`)

const result = spawnSync(
  'npx',
  ['playwright', 'test', '-c', 'playwright.visual.config.ts', '--update-snapshots'],
  {
    cwd: root,
    // `shell: true` is required for npx on Windows.
    shell: true,
    stdio: 'inherit',
    env: { ...process.env, VISUAL_UPDATE: '1' },
  },
)

    if (result.status !== 0) {
      console.error('visual baseline update failed')
      process.exit(result.status ?? 1)
    }

const dir = resolve(root, 'tests/visual/__screenshots__')
const files = readdirSync(dir).filter((f) => f.startsWith(`${process.platform}-`))
console.log(`\n✔ ${files.length} ${process.platform} baselines in tests/visual/__screenshots__/`)
for (const file of files.sort()) console.log(`   ${file}`)
console.log('\nReview with: git status tests/visual/__screenshots__')