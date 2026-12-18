# Development conventions

## Non-negotiables

1. **No logic in components.** Every algorithm belongs in `src/core/*` as a pure function with unit
   tests. Components bind state to functions and render results.
2. **No unchecked output.** If a function can fail on user input, it throws an `Error` with a
   human-readable message and the component renders it in `.tb-error`. Silent failures and partial
   output are treated as bugs.
3. **No fabricated data.** Network failures, CORS restrictions and unsupported formats are reported
   as such.
4. **No `v-html`.** User content is never interpreted as markup.
5. **Both locales or nothing.** A tool without `zh` and `en` copy fails the validator.

## Code style

- TypeScript `strict`, `noUnusedLocals`, `verbatimModuleSyntax`.
- `npm run typecheck` must pass with zero errors; no `@ts-ignore`.
- Comments explain *why* (a constraint, a browser quirk, a security decision), never *what*.
- CSS uses design tokens from `styles/tokens.css`; no hard-coded colours in components except in
  genuinely theme-independent spots (e.g. a colour swatch preview).
- Prefer `TextTool` for input→output tools so copy/download/clear stay identical everywhere.

## Testing strategy

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest | every `core/*` function: normal, empty, invalid, boundary, CJK, large input |
| Component | Vitest + @vue/test-utils | card rendering, favorites toggle, privacy note, copy button state |
| E2E | Playwright | deep links, tool interaction, search palette, theme persistence, 404 |

Deliberate test choices:

- Crypto tests use published vectors (SHA-256 of `abc`, RFC 4231 HMAC) rather than values the
  implementation produced.
- Parser tests assert the *rejection* path (mismatched XML tags, unbalanced CSS braces, unterminated
  string literals), because that is where formatting tools silently corrupt data.
- The diff test asserts a size guard exists, so a pathological input cannot hang the tab.

Run before every commit:

```bash
npm run validate && npm run typecheck && npm test
```

## Adding helper logic

Add it to the smallest relevant `core/` module, export it, and write tests **in the same commit**.
If a helper is only used once by one tool and has no branching, keep it inline — not everything
needs to be shared.

## Debugging SSG differences

If a page renders in the browser but not in `dist/`:

1. Confirm the route is in `router/staticPaths.ts`.
2. Confirm the server render doesn't depend on `window`/`localStorage` (guard with `import.meta.env.SSR`
   or an `isClient` check).
3. Check whether the component resolves asynchronously — guards handle tools, but a component using
   `onMounted` to fetch data will render empty until hydration.
